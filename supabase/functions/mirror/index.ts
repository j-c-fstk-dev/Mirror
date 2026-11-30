import { createClient } from "npm:@supabase/supabase-js@2";
import { transition, type Command } from "../_shared/engine.ts";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Content-Type": "application/json",
};
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers });
class ProviderLimit extends Error {
  constructor(readonly providerCode: string) {
    super("provider-limit");
  }
}
async function generate(instruction: string, data: unknown) {
  const key = Deno.env.get("ZAI_API_KEY");
  if (!key) throw Error("provider-unconfigured");
  const response = await fetch(
    "https://api.z.ai/api/paas/v4/chat/completions",
    {
      method: "POST",
      signal: AbortSignal.timeout(45000),
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "glm-4.7-flash",
        thinking: { type: "disabled" },
        messages: [
          { role: "system", content: instruction },
          { role: "user", content: JSON.stringify(data) },
        ],
      }),
    },
  );
  if ([401,403].includes(response.status)) throw Error("provider-key");
  if (response.status === 429) {
    const body = await response.json().catch(() => null);
    const code = String(body?.error?.code ?? "");
    throw new ProviderLimit(/^\d{4}$/.test(code) ? code : "");
  }
  if (!response.ok) throw Error("provider-unavailable");
  const text = (await response.json()).choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim())
    throw Error("invalid-model-output");
  return text.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/g, "");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
    if (!token) return json({ error: "session" }, 401);
    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser(token);
    if (authError || !user) return json({ error: "session" }, 401);
    const cmd: Command & { revision: number } = await req.json();
    if (
      !cmd ||
      typeof cmd.id !== "string" ||
      !/^[\w-]{10,80}$/.test(cmd.id) ||
      !["pt-BR", "en"].includes(cmd.locale) ||
      typeof cmd.text !== "string" ||
      cmd.text.length > 6000 ||
      !Number.isSafeInteger(cmd.revision)
    )
      return json({ error: "input" }, 400);
    if (cmd.action === "answer" && !cmd.text.trim())
      return json({ error: "input" }, 400);
    const { data: row, error } = await db
      .from("mirror_profiles")
      .select("state,revision,last_request")
      .eq("user_id", user.id)
      .single();
    if (error || !row) return json({ error: "profile" }, 403);
    if (row.last_request === cmd.id) return json(row);
    if (row.revision !== cmd.revision) return json({ error: "revision" }, 409);
    if (cmd.action === "delete-account") {
      const { error: deleteError } = await db.auth.admin.deleteUser(user.id);
      if (deleteError) throw Error("storage");
      return json({ deleted: true });
    }
    const state = await transition(row.state, cmd, generate);
    const { data: saved, error: writeError } = await db
      .from("mirror_profiles")
      .update({
        state,
        locale: cmd.locale,
        revision: row.revision + 1,
        last_request: cmd.id,
      })
      .eq("user_id", user.id)
      .eq("revision", row.revision)
      .select("state,revision,last_request")
      .maybeSingle();
    if (writeError) throw Error("storage");
    if (!saved) return json({ error: "revision" }, 409);
    return json(saved);
  } catch (err) {
    if (err instanceof ProviderLimit) {
      console.warn("Z.ai HTTP 429", err.providerCode || "unknown");
      return json({ error: "provider-limit", providerCode: err.providerCode }, 429);
    }
    const code = err instanceof Error ? err.message : "unknown";
    if (["unknown-action", "phase", "input"].includes(code))
      return json({ error: code }, 400);
    return json(
      {
        error:
          ["provider-unconfigured","provider-key","provider-limit"].includes(code) ? code : "temporarily-unavailable",
      },
      503,
    );
  }
});
