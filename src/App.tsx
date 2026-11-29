import { Entry } from "./Entry";
import { Room } from "./Room";
import type { Locale } from "./main";
import "./portal.css";
export function Glass() {
  return (
    <div className="alcove" aria-hidden="true">
      <div className="glass">
        <i />
        <span>✧</span>
      </div>
      <div className="plinth" />
    </div>
  );
}
export function App({ locale }: { locale: Locale }) {
  const en = locale === "en",
    path = location.pathname;
  if (path === "/privacy" || path === "/terms") {
    const privacy = path === "/privacy";
    return (
      <main className="paper">
        <a href="/">← Mirror</a>
        <h1>
          {privacy
            ? en
              ? "Privacy"
              : "Privacidade"
            : en
              ? "Terms of use"
              : "Termos de uso"}
        </h1>
        <p>
          {privacy
            ? en
              ? "Your account, interview, and messages are stored in Supabase. Relevant excerpts are sent to Z.ai to compose replies. You can review your memories and delete your account in settings."
              : "Sua conta, entrevista e mensagens ficam no Supabase. Trechos relevantes são enviados à Z.ai para compor as respostas. Você pode revisar as memórias e excluir sua conta nas configurações."
            : en
              ? "Mirror is an imaginative exercise with AI. Your future self is a fictional character shaped by your wishes. You choose which questions to answer and what to do with the conversation."
              : "Mirror é um exercício de imaginação com IA. Seu eu futuro é uma personagem criada a partir dos seus desejos. Você escolhe quais perguntas responder e que decisões tomar a partir da conversa."}
        </p>
      </main>
    );
  }
  if (["/demo", "/mirror", "/chat", "/settings"].includes(path))
    return <Room locale={locale} />;
  if (path === "/enter")
    return (
      <main className="paper">
        <h1>{en ? "Enter the mirror" : "Entrar no espelho"}</h1>
        <Entry locale={locale} />
      </main>
    );
  return (
    <>
      <main className="landing">
        <section>
          <div className="star" aria-hidden="true">
            ✧
          </div>
          <h1>
            {en ? "Meet your" : "Encontre seu"}{" "}
            <em>{en ? "future self." : "eu do futuro."}</em>
          </h1>
          <p>
            {en
              ? "Tell the mirror about the life you imagine. On the other side, a version of you is waiting for a conversation."
              : "Conte ao espelho sobre a vida que você imagina. Do outro lado, uma versão sua espera para conversar."}
          </p>
          <a className="cta" href="/enter">
            {en ? "Enter the mirror" : "Entrar no espelho"} <span>↗</span>
          </a>{" "}
          <a href="/demo">{en ? "Try the demo" : "Testar demonstração"}</a>
        </section>
        <Glass />
      </main>
      <footer>
        <span>Mirror</span>
        <a href="https://github.com/j-c-fstk-dev/Mirror">
          {en ? "Source code" : "Código-fonte"}
        </a>
        <a href="/terms">{en ? "Terms" : "Termos"}</a>
        <a href="/privacy">{en ? "Privacy" : "Privacidade"}</a>
      </footer>
    </>
  );
}
