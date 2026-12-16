
import React from "react";
import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import { API_BASE_URL } from "../utils/api.js";

const API_URL = `${API_BASE_URL}/users/language/`;

function LanguageSelector() {
  const { i18n, t } = useTranslation();

  const handleLanguageChange = async (event) => {
    const language = event.target.value;

    // Change the entire React application language
    await i18n.changeLanguage(language);

    // Save language in browser
    localStorage.setItem("zaylo_language", language);

    // Save language in Django for logged-in users
    const token = sessionStorage.getItem("zaylo_access_token");

    if (token) {
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ language }),
        });

        if (!response.ok) {
          console.error("Could not save language preference.");
        }
      } catch (error) {
        console.error("Language API error:", error);
      }
    }
  };

  return (
    <div className="navbar-language-wrap">
      <Globe size={17} className="navbar-language-icon" />

      <select
        className="navbar-language-select"
        value={i18n.resolvedLanguage || "en"}
        onChange={handleLanguageChange}
        aria-label={t("language")}
      >
        <option value="en">English</option>
        <option value="te">తెలుగు</option>
        <option value="hi">हिन्दी</option>
      </select>
    </div>
  );
}

export default LanguageSelector;
