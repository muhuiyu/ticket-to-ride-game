import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Language } from "@ttr/shared";
import { dictionaries, translate, type TranslationKey } from "./translations.js";

const STORAGE_KEY = "ttr_language";

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  /** Translates a server error *code* (e.g. "NOT_YOUR_TURN"), falling back to the raw code if unknown. */
  tError: (code: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadLanguage(): Language {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "ja" || stored === "en" ? stored : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => loadLanguage());

  function setLanguage(next: Language) {
    setLanguageState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key, vars) => translate(language, key, vars),
      tError: (code) => {
        const key = `error.${code}` as TranslationKey;
        return dictionaries[language][key] ?? dictionaries.en[key] ?? code;
      },
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}
