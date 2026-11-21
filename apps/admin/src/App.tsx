import { useTranslation } from "react-i18next";

export function App() {
  const { t } = useTranslation();
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", color: "#0b1f3a" }}>
      <h1>{t("app.title")}</h1>
      <p>{t("app.subtitle")}</p>
      <p>{t("app.placeholder")}</p>
    </main>
  );
}
