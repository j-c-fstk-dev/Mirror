import { useState } from "react";
import type { State } from "../supabase/functions/_shared/engine";
export function Memories({
  state,
  en,
  busy,
  send,
}: {
  state: State;
  en: boolean;
  busy: boolean;
  send: (action: string, text: string, target: string) => Promise<void>;
}) {
  const [target, select] = useState("portrait"),
    [draft, edit] = useState(state.portrait ?? "");
  const items = [
    {
      id: "portrait",
      text: state.portrait ?? "",
      label: en ? "Approved portrait" : "Retrato aprovado",
    },
    ...state.answers
      .filter((a) => !a.skipped)
      .map((a) => ({ id: a.id, text: a.text, label: a.text.slice(0, 60) })),
    ...(state.notes ?? []).map((text, i) => ({
      id: "note-" + i,
      text,
      label: text.slice(0, 60),
    })),
  ];
  return (
    <details>
      <summary>{en ? "Review memories" : "Revisar memórias"}</summary>
      <label>
        {en ? "Memory" : "Memória"}{" "}
        <select
          value={target}
          onChange={(e) => {
            select(e.target.value);
            edit(items.find((x) => x.id === e.target.value)?.text ?? "");
          }}
        >
          {items.map((i) => (
            <option value={i.id} key={i.id}>
              {i.label}
            </option>
          ))}
        </select>
      </label>
      <textarea
        aria-label={en ? "Memory text" : "Texto da memória"}
        value={draft}
        onChange={(e) => edit(e.target.value)}
        maxLength={6000}
      />
      <p>
        {en
          ? "Corrections rebuild your character and its notes. Earlier messages stay in your history. Forgetting a memory clears the chat. Replacing the full portrait also clears interview answers."
          : "Corrigir reconstrói a personagem e as notas. As mensagens anteriores ficam no histórico. Esquecer uma memória limpa o chat. Substituir o retrato inteiro também limpa as respostas da entrevista."}
      </p>
      <div className="actions">
        <button
          disabled={busy || !draft.trim()}
          onClick={() => send("edit-memory", draft, target)}
        >
          {en ? "Save correction" : "Salvar correção"}
        </button>
        <button disabled={busy} onClick={() => send("forget", "", target)}>
          {en ? "Forget" : "Esquecer"}
        </button>
      </div>
    </details>
  );
}
