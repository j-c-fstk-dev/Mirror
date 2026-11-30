import { invocationCode, turnFeedback, retryOverload } from "./turnFeedback";
import { LookingGlass, MirrorWords } from "./LookingGlass";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "./backend";
import { opening, type State } from "../supabase/functions/_shared/engine";
import type { Locale } from "./main";
import { Memories } from "./Memories";
import { previewRow, previewTurn, clearPreview } from "./Preview";
export function Room({ locale }: { locale: Locale }) {
  const en = locale === "en";
  const demo =
    location.pathname === "/demo" ||
    new URLSearchParams(location.search).get("preview") === "1";
  const [row, show] = useState<{ state: State; revision: number } | null>(null),
    [text, edit] = useState(""),
    [busy, wait] = useState(false),
    [error, report] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [newReply, setNewReply] = useState<number | null>(null);
  const questionView = useRef<HTMLDivElement>(null);
  const pending = useRef<{ signature: string; id: string } | null>(null);
  const load = useCallback(async () => {
    if (demo) {
      show(previewRow());
      return;
    }
    if (!db) {
      location.replace("/enter");
      return;
    }
    const {
      data: { session },
    } = await db.auth.getSession();
    if (!session) {
      location.replace("/enter");
      return;
    }
    const { data, error } = await db
      .from("mirror_profiles")
      .select("state,revision")
      .maybeSingle();
    if (error) {
      report("load");
      return;
    }
    if (!data) {
      location.replace("/enter");
      return;
    }
    report("");
    show(data);
  }, [demo]);
  useEffect(() => {
    void load();
  }, [load]);
  async function send(action: string, value = text, target?: string) {
    if ((!db && !demo) || !row || busy) return;
    const signature = JSON.stringify([
      action,
      value,
      target,
      row.revision,
      locale,
    ]);
    if (pending.current?.signature !== signature)
      pending.current = { signature, id: crypto.randomUUID() };
    wait(true);
    report("");
    try {
      const body = {
        action,
        text: value,
        target,
        id: pending.current.id,
        revision: row.revision,
        locale,
      };
      if (demo && action === "delete-account") {
        clearPreview();
        location.assign("/");
        return;
      }
      const invoke = async () => {
        const {data, error} = await db!.functions.invoke(import.meta.env.VITE_MIRROR_FUNCTION_NAME || "mirror", { body, timeout: 60000 });
        if (error) {
          const code = await invocationCode(error.context);
          if (code === "revision") await load();
          throw Error(code);
        }
        return data;
      };
      const data = demo ? await previewTurn(body) : await retryOverload(invoke, async () => {
        setRetrying(true);
        await new Promise(resolve => setTimeout(resolve, 5000 + Math.random() * 3000));
      });
      if (data.deleted) {
        await db?.auth.signOut({ scope: "local" });
        location.replace("/");
        return;
      }
      setNewReply(
        action === "chat" || action === "synchronize"
          ? data.state.messages.length - 1
          : null,
      );
      show(data);
      if (action === "answer" || action === "skip") {
        requestAnimationFrame(() => questionView.current?.scrollIntoView({ block: "center" }));
      }
      edit("");
      pending.current = null;
    } catch (e) {
      report(e instanceof Error ? e.message : "network");
    } finally {
      setRetrying(false);
      wait(false);
    }
  }
  const state = row?.state;
  const [horizon, choose] = useState("medium");
  const [portrait, revise] = useState("");
  useEffect(() => {
    revise(state?.portrait ?? "");
  }, [state?.portrait]);
  useEffect(() => {
    if (state?.horizon) choose(state.horizon);
  }, [state?.horizon]);
  useEffect(() => {
    if (state?.phase === "chat" && location.pathname === "/mirror")
      history.replaceState(null, "", "/chat" + location.search);
  }, [state?.phase]);
  return (
    <main className="paper">
      <h1>
        {state?.phase === "chat"
          ? en
            ? "Your future self"
            : "Seu eu do futuro"
          : en
            ? "The mirror"
            : "O espelho"}
      </h1>
      {demo && (
        <small>
          {en
            ? "Scripted preview · this tab only"
            : "Demonstração simulada · apenas nesta aba"}
        </small>
      )}
      {error && state?.phase !== "interview" && <p role="alert">{turnFeedback(error,en)} {!row && <button onClick={load}>↻</button>}</p>}
      {!row && !error && <p role="status">{en ? "Opening…" : "Abrindo…"}</p>}
      {state?.phase === "interview" && (
        <>
          <div className="interview-stage" ref={questionView}>
            {!state.answers.length && (
              <small>
                {en
                  ? "I am the mirror. Tell me about the life you want to find."
                  : "Eu sou o espelho. Me conte sobre a vida que você deseja encontrar."}
              </small>
            )}
            <LookingGlass question={state.question ?? opening(locale)} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send("answer");
            }}
          >
            <label>
              {en ? "Your answer" : "Sua resposta"}
              <textarea
                readOnly={busy}
                required
                maxLength={6000}
                value={text}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
            <button disabled={busy || !text.trim()}>
              {busy ? (en ? "Waiting for the mirror…" : "Aguardando o espelho…") : (en ? "Answer" : "Responder")}
            </button>
            {error && <p role="alert">{turnFeedback(error,en)} {en ? "Your draft is still here." : "Sua resposta continua no campo."}</p>}
          </form>
          <div className="actions">
            <button disabled={busy} onClick={() => send("skip", "")}>
              {en ? "Skip" : "Pular"}
            </button>
            <button
              disabled={busy || !state.answers.some((a) => !a.skipped)}
              onClick={() => send("review", "")}
            >
              {en ? "Review my portrait" : "Revisar meu retrato"}
            </button>
            <a href="/">{en ? "Pause" : "Pausar"}</a>
          </div>
        </>
      )}
      {state?.phase === "review" && (
        <section>
          <h2>{en ? "Your portrait" : "Seu retrato"}</h2>
          <label>
            {en
              ? "What did the mirror miss? Edit your portrait."
              : "O que o espelho deixou de fora? Edite seu retrato."}
            <textarea
              maxLength={6000}
              value={portrait}
              onChange={(e) => revise(e.target.value)}
            />
          </label>
          <label>
            {en ? "Which future?" : "Qual futuro?"}{" "}
            <select value={horizon} onChange={(e) => choose(e.target.value)}>
              {["short", "medium", "long"].map((v, i) => (
                <option key={v} value={v}>
                  {
                    (en
                      ? ["Near future", "Medium term", "Long term"]
                      : ["Curto prazo", "Médio prazo", "Longo prazo"])[i]
                  }
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            <button
              disabled={busy || !portrait.trim()}
              onClick={() => send("synchronize", portrait, horizon)}
            >
              {en ? "Synchronize" : "Sincronizar"}
            </button>
            <button disabled={busy} onClick={() => send("resume", "")}>
              {en ? "Keep exploring" : "Continuar entrevista"}
            </button>
          </div>
        </section>
      )}
      {state?.phase === "chat" && (
        <section>
          <div className="thread" aria-live="polite">
            {state.messages.map((m, i) => (
              <article className={m.role} key={i}>
                <small>
                  {m.role === "user"
                    ? en
                      ? "You"
                      : "Você"
                    : en
                      ? "Future self"
                      : "Eu do futuro"}
                </small>
                <p>
                  {m.role === "assistant" && i === newReply ? (
                    <MirrorWords text={m.text} />
                  ) : (
                    m.text
                  )}
                </p>
              </article>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send("chat");
            }}
          >
            <label>
              {en ? "Message" : "Mensagem"}
              <textarea
                value={text}
                onChange={(e) => edit(e.target.value)}
                maxLength={6000}
              />
            </label>
            <button disabled={busy || !text.trim()}>
              {en ? "Send" : "Enviar"}
            </button>
          </form>
          <Memories state={state} en={en} busy={busy} send={send} />
        </section>
      )}
      {retrying && <p role="status">{en ? "Z.ai is busy. Trying your message once more…" : "A Z.ai está ocupada. Tentando sua resposta mais uma vez…"}</p>}
      {busy && !retrying && (
        <div role="status" className="sync">
          <span aria-hidden="true">✧</span>
          {state?.phase === "review"
            ? en
              ? "Finding your reflection…"
              : "Encontrando seu reflexo…"
            : en
              ? "The mist stirs…"
              : "A névoa se move…"}
        </div>
      )}
      {row && (
        <details>
          <summary>{en ? "Account" : "Conta"}</summary>
          <p>
            <a href="/terms">{en ? "Terms" : "Termos"}</a> ·{" "}
            <a href="/privacy">{en ? "Privacy" : "Privacidade"}</a>
          </p>
          <button
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  en
                    ? "Permanently delete this account and all conversations?"
                    : "Excluir definitivamente a conta e todas as conversas?",
                )
              )
                void send("delete-account", "");
            }}
          >
            {en ? "Delete account" : "Excluir conta"}
          </button>
        </details>
      )}
      {row && (
        <button
          disabled={busy}
          onClick={async () => {
            if (demo) clearPreview();
            else await db?.auth.signOut();
            location.assign("/");
          }}
        >
          {en ? "Sign out" : "Sair da conta"}
        </button>
      )}
    </main>
  );
}
