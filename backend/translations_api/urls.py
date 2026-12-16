from django.urls import path
from .views import translate_dictionary

urlpatterns = [
    path(
        "translate/",
        translate_dictionary,
        name="translate-dictionary"
    ),
]