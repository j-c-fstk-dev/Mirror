import {
  transition,
  type Command,
  type State,
  type Answer,
} from "../supabase/functions/_shared/engine";
const key = "mirror-preview-v1";
export const previewAllowed = () =>
  sessionStorage.getItem("mirror-preview-open") === "yes";
export function startPreview() {
  sessionStorage.setItem("mirror-preview-open", "yes");
  location.assign("/mirror?preview=1");
}
export function clearPreview() {
  sessionStorage.removeItem(key);
  sessionStorage.removeItem("mirror-preview-open");
}
export function previewRow(): { state: State; revision: number } {
  const raw = sessionStorage.getItem(key);
  return raw
    ? JSON.parse(raw)
    : { state: { phase: "interview", answers: [], messages: [] }, revision: 0 };
}
export async function previewTurn(cmd: Command) {
  const row = previewRow(),
    en = cmd.locale === "en";
  const questions = en
    ? [
        "Where would you like to wake up?",
        "Who is there with you?",
        "What do you want to preserve from today?",
        "What would change in six months?",
        "Describe a normal day in that future.",
      ]
    : [
        "Onde você gostaria de acordar?",
        "Quem está por perto nessa cena?",
        "O que você deseja preservar da sua vida de hoje?",
        "O que gostaria de ver mudar em seis meses?",
        "Como seria um dia comum nesse futuro?",
      ];
  const state = await transition(
    row.state,
    cmd,
    async (_instruction, input) => {
      const data = input as { answers?: Answer[]; approvedPortrait?: string };
      if (cmd.action === "review")
        return data
          .answers!.filter((a) => !a.skipped)
          .map((a) => a.text)
          .join("\n");
      if (cmd.action === "synchronize")
        return JSON.stringify({
          biography: data.approvedPortrait,
          greeting:
            (en
              ? "I was thinking about what you told me. "
              : "Estava pensando no que você me contou. ") +
            data.approvedPortrait,
        });
      if (cmd.action === "chat")
        return JSON.stringify({
          reply:
            (en
              ? "I remember this part of our portrait. "
              : "Lembro deste trecho do nosso retrato. ") + row.state.portrait,
          note: cmd.text,
        });
      return JSON.stringify({
        question: questions[row.state.answers.length % questions.length],
        topics: [],
      });
    },
  );
  const next = { revision: row.revision + 1, state };
  sessionStorage.setItem(key, JSON.stringify(next));
  return next;
}
