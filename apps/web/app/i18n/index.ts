import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";

/**
 * English only at launch (PAGE-05). Arabic will add `ar.json` and set `dir="rtl"`.
 * Initialised synchronously so server and client render the same text.
 */
export const DEFAULT_LANG = "en";
export const DIRECTION: Record<string, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    lng: DEFAULT_LANG,
    fallbackLng: DEFAULT_LANG,
    resources: { en: { translation: en } },
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

export default i18n;
