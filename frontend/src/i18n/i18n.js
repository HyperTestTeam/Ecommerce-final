
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import translations from "./translations.js";

// Supported languages
export const supportedLanguages = [
  "en",
  "hi",
  "ta",
  "te",
  "kn",
  "ml",
  "bn",
  "mr",
];

// Backend URL
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

// Local storage keys
const LANGUAGE_STORAGE_KEY = "zaylo_language";

// New cache version
const CACHE_PREFIX = "zaylo_gemini_translations_v3_";

// Get saved language safely
function getSavedLanguage() {
  try {
    const language = localStorage.getItem(LANGUAGE_STORAGE_KEY);

    return supportedLanguages.includes(language)
      ? language
      : "en";
  } catch {
    return "en";
  }
}

const savedLanguage = getSavedLanguage();

// Initialize i18next
const initialization = i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries(translations).map(([language, values]) => [
      language,
      {
        translation: values,
      },
    ])
  ),

  lng: savedLanguage,

  fallbackLng: "en",

  supportedLngs: supportedLanguages,

  interpolation: {
    escapeValue: false,
  },

  react: {
    useSuspense: false,
  },
});

// Get cached translations
function getCachedTranslations(language) {
  try {
    const cached = localStorage.getItem(
      `${CACHE_PREFIX}${language}`
    );

    if (!cached) return null;

    const parsed = JSON.parse(cached);

    return parsed && typeof parsed === "object"
      ? parsed
      : null;
  } catch (error) {
    console.warn("Unable to read translation cache:", error);
    return null;
  }
}

// Save translations
function saveCachedTranslations(language, data) {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${language}`,
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn("Unable to save translation cache:", error);
  }
}

// Request translations from Django and Gemini
async function getGeminiTranslations(language) {
  const response = await fetch(
    `${API_BASE_URL}/api/translations/translate/`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        language,
        translations: translations.en,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error || "Translation request failed"
    );
  }

  if (
    !result.translations ||
    typeof result.translations !== "object"
  ) {
    throw new Error("Invalid translation response");
  }

  return result.translations;
}

// Merge manual and Gemini translations
function mergeTranslations(language, geminiTranslations = {}) {
  const english = translations.en || {};
  const manual = translations[language] || {};

  // Start with Gemini translations
  const merged = {
    ...geminiTranslations,
  };

  // Apply manual translations.
  // Ignore values copied from English using ...en.
  Object.entries(manual).forEach(([key, value]) => {
    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      value !== english[key]
    ) {
      merged[key] = value;
    }
  });

  return merged;
}

// Load language translations
async function loadLanguage(language) {
  if (language === "en") {
    return translations.en;
  }

  const cachedTranslations = getCachedTranslations(language);

  let geminiTranslations = cachedTranslations || {};

  // Fetch translations if no cache exists
  if (!cachedTranslations) {
    try {
      geminiTranslations = await getGeminiTranslations(language);

      saveCachedTranslations(language, geminiTranslations);
    } catch (error) {
      console.error("Gemini translation error:", error);
    }
  }

  return mergeTranslations(language, geminiTranslations);
}

// Change website language
export async function changeAppLanguage(language) {
  await initialization;

  if (!supportedLanguages.includes(language)) {
    throw new Error("Unsupported language: " + language);
  }

  try {
    const languageDictionary = await loadLanguage(language);

    // Replace existing bundle with updated translations
    i18n.removeResourceBundle(language, "translation");

    i18n.addResourceBundle(
      language,
      "translation",
      languageDictionary,
      true,
      true
    );

    // Save selected language
    localStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      language
    );

    // Change language immediately
    await i18n.changeLanguage(language);

    return language;

  } catch (error) {
    console.error("Unable to change language:", error);

    // Still allow the manually available translations
    const manualTranslations = mergeTranslations(language);

    i18n.addResourceBundle(
      language,
      "translation",
      manualTranslations,
      true,
      true
    );

    localStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      language
    );

    await i18n.changeLanguage(language);

    return language;
  }
}

// Restore previously selected language
async function restoreSavedLanguage() {
  await initialization;

  if (savedLanguage !== "en") {
    try {
      await changeAppLanguage(savedLanguage);
    } catch (error) {
      console.error("Unable to restore saved language:", error);
    }
  }
}

// Restore language on website startup
void restoreSavedLanguage();

export default i18n;
