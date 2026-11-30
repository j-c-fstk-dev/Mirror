const messages = {
  "missing-function": ["A função mirror não foi encontrada neste projeto Supabase. Publique a Edge Function mirror.", "The mirror function was not found in this Supabase project. Deploy the mirror Edge Function."],
  "provider-unconfigured": ["Configure ZAI_API_KEY nos secrets da função mirror no Supabase.", "Set ZAI_API_KEY in the Supabase function secrets."],
  "provider-key": ["A Z.ai recusou o acesso ao modelo. Confira a chave e as permissões na Z.ai.", "Z.ai denied access to the model. Check the key and its permissions."],
  "provider-limit": ["A Z.ai atingiu um limite de uso. Aguarde e tente novamente.", "Z.ai reached a usage limit. Wait and try again."],
  session: ["Sua sessão expirou. Entre novamente.", "Your session expired. Sign in again."],
  revision: ["O espelho foi atualizado em outra solicitação. Confira a pergunta e tente novamente.", "Another request updated the mirror. Check the question and retry."],
  network: ["O navegador não recebeu resposta da função mirror. Confira as invocações no Supabase e tente novamente.", "The browser received no response from mirror. Check Supabase invocations and retry."],
  generic: ["O espelho não conseguiu concluir. Tente novamente.", "The mirror could not finish. Please try again."],
};
export function turnFeedback(code: string, en: boolean) {
  const limit = /^provider-limit:(\d{4})$/.exec(code);
  if (limit) {
    const explanations: Record<string, [string, string]> = {
      "1113": ["Confira o saldo ou pacote disponível na conta Z.ai.", "Check the balance or resource package in Z.ai."],
      "1302": ["A frequência de chamadas atingiu o limite. Aguarde antes de reenviar.", "Request rate limit reached. Wait before resending."],
      "1305": ["O serviço está temporariamente sobrecarregado. Tente mais tarde.", "The service is overloaded. Try again later."],
      "1308": ["Confira no painel da Z.ai quando a cota do período será renovada.", "Check the quota reset time in Z.ai."],
      "1310": ["A cota semanal ou mensal se esgotou. Consulte a renovação no painel.", "Weekly or monthly quota exhausted. Check the reset time."],
      "1311": ["O plano atual não inclui esse modelo.", "The current plan does not include this model."],
    };
    const detail = explanations[limit[1]] ?? ["Consulte este código no painel da Z.ai.", "Check this code with Z.ai."];
    return `Z.ai (${limit[1]}): ${detail[en ? 1 : 0]}`;
  }
  const key = Object.hasOwn(messages, code) ? code as keyof typeof messages : "generic";
  return messages[key][en ? 1 : 0];
}

export async function invocationCode(response?: Response) {
  if (!response || typeof response.json !== "function") return "network";
  const body = await response.json().catch(() => null);
  if (response.status === 404) return "missing-function";
  if (response.status === 401) return "session";
  if (body?.error === "provider-limit" && /^\d{4}$/.test(String(body.providerCode))) {
    return "provider-limit:" + body.providerCode;
  }
  return typeof body?.error === "string" ? body.error : "generic";
}

export async function retryOverload<T>(attempt: () => Promise<T>, pause: () => Promise<void>): Promise<T> {
  try {
    return await attempt();
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "provider-limit:1305") throw error;
    await pause();
    return attempt();
  }
}
