
import hashlib
import json
import requests

from django.conf import settings
from django.core.cache import cache

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status


SUPPORTED_LANGUAGES = {
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
    "kn": "Kannada",
    "ml": "Malayalam",
    "bn": "Bengali",
    "mr": "Marathi",
}

GEMINI_MODEL = "gemini-3.8-flash"


@api_view(["POST"])
@permission_classes([AllowAny])
def translate_dictionary(request):

    language = request.data.get("language")
    source = request.data.get("translations")

    if language not in SUPPORTED_LANGUAGES:
        return Response(
            {"error": "Unsupported language"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(source, dict) or not source:
        return Response(
            {"error": "A translation dictionary is required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(source) > 200:
        return Response(
            {"error": "Too many translation entries"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not all(
        isinstance(key, str)
        and isinstance(value, str)
        and len(key) <= 150
        and len(value) <= 1500
        for key, value in source.items()
    ):
        return Response(
            {"error": "Invalid translation dictionary"},
            status=status.HTTP_400_BAD_REQUEST
        )

    source_json = json.dumps(
        source,
        ensure_ascii=False,
        sort_keys=True
    )

    source_hash = hashlib.sha256(
        source_json.encode("utf-8")
    ).hexdigest()

    cache_key = f"zaylo_translation_{language}_{source_hash}"

    cached_translation = cache.get(cache_key)

    if cached_translation:
        return Response({
            "language": language,
            "translations": cached_translation,
            "cached": True
        })

    api_key = settings.GEMINI_API_KEY

    if not api_key:
        return Response(
            {"error": "Gemini API key is not configured"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    language_name = SUPPORTED_LANGUAGES[language]

    prompt = f"""
You are a professional website localization translator.

Translate the following English website dictionary into {language_name}.

Important rules:
1. Preserve every JSON key exactly as provided.
2. Translate only the values.
3. Preserve placeholders such as {{count}}, {{name}}, and {{price}}.
4. Keep product names, brand names, ZAYLO, ZAYLO.in and technical terms unchanged when appropriate.
5. Return natural, simple language suitable for an Indian e-commerce website.
6. Do not add explanations or Markdown.
7. Return only valid JSON.

English dictionary:
{source_json}
"""

    url = (
        "https://generativelanguage.googleapis.com/"
        f"v1beta/models/{GEMINI_MODEL}:generateContent"
    )

    try:
        response = requests.post(
            url,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key,
            },
            json={
                "contents": [{
                    "parts": [{"text": prompt}]
                }],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "temperature": 0.2,
                }
            },
            timeout=90
        )

        response.raise_for_status()

        result = response.json()

        generated_text = (
            result["candidates"][0]["content"]["parts"][0]["text"]
        )

        translated = json.loads(generated_text)

        if not isinstance(translated, dict):
            raise ValueError("Gemini returned an invalid dictionary")

        # Keep only the original keys and valid translated string values.
        cleaned_translation = {}

        for key, original_value in source.items():
            translated_value = translated.get(key)

            if isinstance(translated_value, str) and translated_value.strip():
                cleaned_translation[key] = translated_value
            else:
                cleaned_translation[key] = original_value

        cache.set(
            cache_key,
            cleaned_translation,
            timeout=86400
        )

        return Response({
            "language": language,
            "translations": cleaned_translation,
            "cached": False
        })

    except requests.RequestException:
        return Response(
            {"error": "Unable to connect to Gemini. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY
        )

    except (KeyError, IndexError, TypeError, ValueError, json.JSONDecodeError):
        return Response(
            {"error": "Gemini returned an invalid translation response"},
            status=status.HTTP_502_BAD_GATEWAY
        )
