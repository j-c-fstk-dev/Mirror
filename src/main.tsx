import { createRoot } from "react-dom/client";
import { useState } from "react";
import { App } from "./App";
export type Locale = "pt-BR" | "en";
function Root() {
  const [locale, setLocale] = useState<Locale>(
    localStorage.getItem("mirror-lang") === "en" ? "en" : "pt-BR",
  );
  document.documentElement.lang = locale;
  return (
    <>
      <header>
        <a href="/">Mirror</a>
        <button
          onClick={() => {
            const next = locale === "en" ? "pt-BR" : "en";
            localStorage.setItem("mirror-lang", next);
            setLocale(next);
          }}
        >
          {locale === "en" ? "Português" : "English"}
        </button>
      </header>
      <App locale={locale} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
