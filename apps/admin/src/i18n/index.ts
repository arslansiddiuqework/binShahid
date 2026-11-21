import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";

/** English only for now (PAGE-05); full i18n setup in T0.06. */
if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    resources: { en: { translation: en } },
    initAsync: false,
    interpolation: { escapeValue: false },
  });
}

export default i18n;
