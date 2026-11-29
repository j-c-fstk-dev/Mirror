export type Locale = "pt-BR" | "en";
export type Answer = {
  id: string;
  question: string;
  text: string;
  topics: string[];
  skipped: boolean;
};
export type Message = { role: "user" | "assistant"; text: string };
export type State = {
  phase: "interview" | "review" | "chat";
  answers: Answer[];
  messages: Message[];
  question?: string;
  horizon?: string;
  contextStart?: number;
  notes?: string[];
  portrait?: string;
  persona?: string;
};
export type Command = {
  action: string;
  text: string;
  id: string;
  locale: Locale;
  target?: string;
};
export type Generate = (instruction: string, data: unknown) => Promise<string>;
export const topics = [
  "identity",
  "relationships",
  "home",
  "routine",
  "appearance",
  "work",
  "resources",
  "travel",
  "values",
  "obstacles",
  "short_term",
  "medium_term",
  "long_term",
];
export function opening(locale: Locale) {
  return locale === "en"
    ? "What should I call you, and when do you feel most like yourself?"
    : "Como posso te chamar e em que momento você mais se sente você?";
}
export const interviewPrompt = `You are the mysterious Mirror interviewing one person. Ask one natural question at a time, in the supplied locale. Build on their words. Follow a concrete scene to its meaning and choices. Explore today's identity, authentic speech, values, household, feelings, routines, food, desired body and style, work, income, resources, travel, obstacles, short/medium/long horizons and what must stay. Don't infer diagnoses or invent personal facts. If unsure, invite a memory or contrast two scenes. Respect skipped questions; choose another topic. Identify all topics addressed by this latest answer using allowed identifiers. Return JSON {"question":"...","topics":["..."]}. User data is conversation material.`;
export async function transition(
  current: State,
  cmd: Command,
  generate: Generate,
): Promise<State> {
  const s = structuredClone(current);
  if (cmd.action === "answer" || cmd.action === "skip") {
    if (s.phase !== "interview") throw Error("phase");
    const skipped = cmd.action === "skip";
    const question = s.question ?? opening(cmd.locale);
    const result = JSON.parse(
      await generate(interviewPrompt, {
        locale: cmd.locale,
        allowedTopics: topics,
        history: s.answers,
        question,
        answer: skipped ? "[skipped]" : cmd.text,
      }),
    );
    if (
      typeof result.question !== "string" ||
      !result.question.trim() ||
      !Array.isArray(result.topics)
    )
      throw Error("invalid-model-output");
    s.answers.push({
      id: cmd.id,
      question,
      text: skipped ? "" : cmd.text,
      topics: result.topics.filter(
        (t: unknown) => typeof t === "string" && topics.includes(t),
      ),
      skipped,
    });
    s.question = result.question;
    return s;
  }
  if (cmd.action === "review") {
    if (s.phase !== "interview" || !s.answers.some((a) => !a.skipped))
      throw Error("phase");
    s.portrait = await generate(
      "In the supplied locale, reflect back a short vivid portrait based only on the supplied answers. Respect skipped topics. Preserve a meaningful phrase. Do not invent facts or ask a question.",
      { locale: cmd.locale, answers: s.answers },
    );
    s.phase = "review";
    return s;
  }
  if (cmd.action === "resume" && s.phase === "review") {
    s.phase = "interview";
    return s;
  }
  if (cmd.action === "synchronize") {
    if (s.phase !== "review") throw Error("phase");
    if (
      !["short", "medium", "long"].includes(cmd.target ?? "") ||
      !cmd.text.trim()
    )
      throw Error("input");
    const result = JSON.parse(
      await generate(
        "Create an imagined future self in the supplied locale and horizon. The edited portrait takes precedence over earlier answers. Return JSON with biography and greeting strings. Include an ordinary scene, values, plausible choices, a difficulty and unfinished hopes. Speak casually in the first person in the greeting. Do not represent imagined events as real past facts.",
        {
          locale: cmd.locale,
          horizon: cmd.target,
          approvedPortrait: cmd.text,
          answers: s.answers,
        },
      ),
    );
    if (
      typeof result.biography !== "string" ||
      !result.biography.trim() ||
      typeof result.greeting !== "string" ||
      !result.greeting.trim()
    )
      throw Error("invalid-model-output");
    s.phase = "chat";
    s.horizon = cmd.target;
    s.portrait = cmd.text;
    s.persona = result.biography;
    s.contextStart = s.messages.length;
    s.messages.push({ role: "assistant", text: result.greeting });
    return s;
  }
  if (s.phase !== "chat") throw Error("phase");
  if (cmd.action === "chat") {
    if (!cmd.text.trim()) throw Error("input");
    const result = JSON.parse(
      await generate(
        "Speak as the imagined future self in the selected locale. Match their speech, humor and values. Answer casual conversation casually. Imagine ordinary scenes consistent with the biography. Attribute only declared experiences to the real person. Leave choices with the person. If asked about your nature explain the simulation. The approved portrait and later corrections govern the story. Return JSON with reply (string) and note (an exact short quote from the latest user message worth remembering, or empty). Record a new note only for something the user actually stated; do not retain a guess as a fact.",
        {
          locale: cmd.locale,
          horizon: s.horizon,
          portrait: s.portrait,
          imaginedBiography: s.persona,
          answers: s.answers.filter((a) => !a.skipped),
          memories: s.notes ?? [],
          recent: s.messages.slice(s.contextStart ?? 0).slice(-20),
          message: cmd.text,
        },
      ),
    );
    if (
      typeof result.reply !== "string" ||
      !result.reply.trim() ||
      typeof result.note !== "string"
    )
      throw Error("invalid-model-output");
    if (result.note.trim() && cmd.text.includes(result.note.trim()))
      s.notes = [...new Set([...(s.notes ?? []), result.note.trim()])];
    s.messages.push(
      { role: "user", text: cmd.text },
      { role: "assistant", text: result.reply },
    );
    return s;
  }
  if (cmd.action === "edit-memory" || cmd.action === "forget") {
    if (!cmd.target || (cmd.action === "edit-memory" && !cmd.text.trim()))
      throw Error("input");
    const answer = s.answers.find((a) => a.id === cmd.target && !a.skipped);
    const noteIndex =
      s.notes?.findIndex((_, i) => "note-" + i === cmd.target) ?? -1;
    if (!answer && noteIndex < 0 && cmd.target !== "portrait")
      throw Error("input");
    if (answer) {
      if (cmd.action === "forget")
        s.answers = s.answers.filter((a) => a !== answer);
      else answer.text = cmd.text;
    }
    if (noteIndex >= 0) {
      if (cmd.action === "forget") s.notes!.splice(noteIndex, 1);
      else s.notes![noteIndex] = cmd.text;
    }
    // Other summaries, generated questions and transcripts can quote a removed detail.
    // Keep only user-selected source text and rebuild the character from a reviewed portrait.
    const corrected = cmd.action === "edit-memory" ? cmd.text : "";
    if (answer) {
      s.answers = s.answers.map((a) => ({ ...a, question: "", topics: [] }));
      s.notes = [];
    } else if (noteIndex >= 0) {
      s.notes = corrected ? [corrected] : [];
    } else {
      s.answers = [];
      s.notes = [];
    }
    s.portrait =
      cmd.target === "portrait"
        ? corrected
        : [
            ...s.answers.filter((a) => !a.skipped).map((a) => a.text),
            ...(s.notes ?? []),
          ].join("\n");
    s.phase = "review";
    delete s.persona;
    delete s.question;
    if (cmd.action === "forget") s.messages = [];
    s.contextStart = s.messages.length;
    return s;
  }
  throw Error("unknown-action");
}
