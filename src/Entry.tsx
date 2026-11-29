import { useState } from "react";
import { db, TERMS } from "./backend";
import type { Locale } from "./main";
export function Entry({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const [email, setEmail] = useState(""),
    [accepted, accept] = useState(false),
    [message, tell] = useState(""),
    [busy, wait] = useState(false);
  async function enter() {
    if (!accepted || !db) return;
    wait(true);
    tell("");
    try {
      const { data, error } = await db.auth.getUser();
      if (!error && data.user) {
        const { error: saveError } = await db.rpc("enter_mirror", {
          language: locale,
          terms: TERMS,
        });
        if (saveError) throw saveError;
        location.assign("/mirror");
        return;
      }
      const { error: sendError } = await db.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: location.origin + "/enter" },
      });
      if (sendError) throw sendError;
      tell(
        en
          ? "Open the link in your email, then continue here."
          : "Abra o link no seu e-mail e continue aqui.",
      );
    } catch {
      tell(
        en
          ? "Could not enter. Check your connection and try again."
          : "Não foi possível entrar. Confira a conexão e tente novamente.",
      );
    } finally {
      wait(false);
    }
  }
  const [signed, setSigned] = useState(false);
  useSession(setSigned);
  return (
    <>
      <section>
        {" "}
        <a className="cta" href="/demo">
          {en ? "Try a scripted preview" : "Testar demonstração guiada"}
        </a>
        <small>
          {en
            ? "Simulated answers, stored only in this tab. Use fictional details."
            : "Respostas simuladas, salvas só nesta aba. Use detalhes fictícios."}
        </small>
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void enter();
        }}
      >
        {!signed && (
          <label>
            E-mail{" "}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => accept(e.target.checked)}
          />{" "}
          {en ? "I have read the" : "Li os"}{" "}
          <a href="/terms">{en ? "terms" : "termos"}</a> {en ? "and" : "e"}{" "}
          <a href="/privacy">
            {en ? "privacy notice" : "aviso de privacidade"}
          </a>
          .
        </label>
        <button disabled={!db || !accepted || busy}>
          {signed
            ? en
              ? "Continue"
              : "Continuar"
            : en
              ? "Send sign-in link"
              : "Enviar link de acesso"}
        </button>
        {!db && (
          <p>
            {en
              ? "Account access awaits Supabase configuration."
              : "O acesso por conta aguarda a configuração do Supabase."}
          </p>
        )}
        <p role="status">{message}</p>
      </form>
    </>
  );
}
import { useEffect } from "react";
function useSession(update: (value: boolean) => void) {
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((_event, session) =>
      update(Boolean(session)),
    );
    return () => sub?.data.subscription.unsubscribe();
  }, [update]);
}
