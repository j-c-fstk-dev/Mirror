import test from "node:test";
import assert from "node:assert/strict";
import { transition } from "../supabase/functions/_shared/engine.ts";

const empty = { phase: "interview", answers: [], messages: [] };
function turn(state, action, text, target, generate, locale = "pt-BR") {
  return transition(
    state,
    { action, text, target, locale, id: crypto.randomUUID() },
    generate,
  );
}
const fixed = (value) => async () =>
  typeof value === "string" ? value : JSON.stringify(value);

for (const locale of ["pt-BR", "en"]) {
  test(
    "interview, review, synchronization and memory in " + locale,
    async () => {
      const answer = await turn(
        empty,
        "answer",
        "Oficina perto da família",
        undefined,
        fixed({
          question: "Em qual cidade?",
          topics: ["home", "relationships", "invented"],
        }),
        locale,
      );
      assert.deepEqual(answer.answers[0].topics, ["home", "relationships"]);
      const skipped = await turn(
        answer,
        "skip",
        "",
        undefined,
        fixed({ question: "Qual seria o primeiro passo?", topics: [] }),
        locale,
      );
      assert.equal(skipped.answers[1].skipped, true);
      const reviewed = await turn(
        skipped,
        "review",
        "",
        undefined,
        fixed("Um ateliê perto de casa."),
        locale,
      );
      const synced = await turn(
        reviewed,
        "synchronize",
        "Uma oficina pequena.",
        "short",
        fixed({
          biography: "Um sábado na oficina.",
          greeting: "Ainda tem serragem aqui.",
        }),
        locale,
      );
      const chat = await turn(
        synced,
        "chat",
        "A bancada é verde.",
        undefined,
        async (_, ctx) => {
          assert.equal(ctx.locale, locale);
          assert.equal(ctx.answers.length, 1);
          return JSON.stringify({
            reply: "Lembro da bancada!",
            note: "A bancada é verde.",
          });
        },
        locale,
      );
      assert.equal(chat.messages.length, 3);
      assert.deepEqual(chat.notes, ["A bancada é verde."]);
      const cleaned = await turn(chat, "forget", "", "note-0", () =>
        assert.fail("no provider required"),
      );
      assert.equal(cleaned.phase, "review");
      assert.doesNotMatch(JSON.stringify(cleaned), /verde|serragem/);
      assert.equal(empty.answers.length, 0);
    },
  );
}
test("invalid response leaves original interview retryable", async () => {
  await assert.rejects(
    turn(empty, "answer", "abc", undefined, fixed({ topics: [] })),
  );
  assert.deepEqual(empty, { phase: "interview", answers: [], messages: [] });
});
test("a chat cannot precede synchronization", async () => {
  await assert.rejects(
    turn(empty, "chat", "hi", undefined, () => assert.fail()),
    /phase/,
  );
});
