export function entryError(err: unknown, stage: "session" | "profile" | "email", en: boolean) {
  const details = typeof err === "object" && err !== null ? err as { code?: unknown; message?: unknown; status?: unknown } : {};
  const code = typeof details.code === "string" && /^[a-zA-Z0-9_]{1,60}$/.test(details.code) ? details.code : "";
  const label = (pt: string, english: string) => en ? english : pt;

  if (stage === "profile" && ["PGRST202", "42883", "42P01", "PGRST205"].includes(code)) {
    return label("O banco do Mirror precisa das migrações do projeto. Aplique as migrações no Supabase e toque em Continuar.", "Mirror's database needs the project migrations. Apply them in Supabase and select Continue.") + " (" + code + ")";
  }
  if (details.status === 401 || ["session_not_found", "bad_jwt", "PGRST301"].includes(code)) {
    return label("Sua sessão expirou. Solicite um novo link de acesso.", "Your session expired. Request a new sign-in link.");
  }
  if (details.status === 429 || code === "over_email_send_rate_limit") {
    return label("Muitos pedidos de acesso. Aguarde um pouco antes de pedir outro link.", "Too many requests. Wait before requesting another link.");
  }
  if (typeof details.message === "string" && /failed to fetch|networkerror|network request failed|load failed/i.test(details.message)) {
    return label("O navegador não conseguiu alcançar o Supabase. Tente novamente.", "Your browser could not reach Supabase. Try again.");
  }
  const message = stage === "profile"
    ? label("O Supabase não conseguiu abrir seu perfil.", "Supabase could not open your profile.")
    : stage === "email" ? label("O Supabase não conseguiu enviar o link.", "Supabase could not send the link.")
    : label("Não foi possível recuperar a sessão de login.", "Could not restore your sign-in session.");
  return code ? message + " (" + code + ")" : message;
}
