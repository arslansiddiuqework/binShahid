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

/** Keep <html lang/dir> in sync so Arabic (RTL) works when it's added (PAGE-05, T0.06). */
function syncDocument(lng: string) {
  document.documentElement.lang = lng;
  document.documentElement.dir = i18n.dir(lng);
}
syncDocument(i18n.language);
i18n.on("languageChanged", syncDocument);

export default i18n;
