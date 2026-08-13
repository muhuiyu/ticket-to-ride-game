import { useLanguage } from "../i18n/LanguageContext.js";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="language-switcher">
      <button
        className={language === "en" ? "lang-button active" : "lang-button"}
        onClick={() => setLanguage("en")}
      >
        EN
      </button>
      <button
        className={language === "ja" ? "lang-button active" : "lang-button"}
        onClick={() => setLanguage("ja")}
      >
        日本語
      </button>
    </div>
  );
}
