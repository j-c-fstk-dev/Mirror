# Mirror · Documento técnico

Especificação inicial para implementação por etapas. Os exemplos usam TypeScript e SQL e ilustram contratos propostos. A integração autenticada, os limites da conta Z.ai e a qualidade dos efeitos em aparelho real serão verificados nas PRs correspondentes. Cronograma de entregas em [Mirror-Plano.md](./Mirror-Plano.md).

## 1. Decisões de arquitetura

| Decisão | Motivo e implicação |
|---|---|
| PWA mobile-first em React, Vite e TypeScript | Um link permite testar a experiência no Android antes do empacotamento. O service worker guarda somente arquivos públicos do app. Entrevista e chat dependem de conexão; a interface preserva o texto em edição durante uma falha. |
| Supabase Auth, Postgres e Edge Functions | O mesmo usuário pode retomar a conversa em outro aparelho. Aplicar RLS às tabelas pessoais. A função deriva a identidade do token autenticado. |
| GLM-4.7-Flash pela API internacional da Z.ai | Modelo listado como gratuito. Configurar o identificador no servidor, tratar cotas e indisponibilidade, e manter o provedor substituível. O SDK segue o formato OpenAI Chat Completions e utiliza credencial da Z.ai. |
| Contexto por pessoa e prompts versionados | Reconstituir a persona a partir de evidências, desejos e biografia imaginada. Correções têm efeito na conversa seguinte. A primeira versão dispensa fine-tuning e banco vetorial. |
| PT-BR e inglês desde a fundação | O perfil é único por pessoa. O idioma da interface e da resposta pode mudar sem regenerar sua história. Preservar falas no idioma original e a unidade/moeda informada. |
| Texto para conversar, câmera para olhar | Nenhuma etapa exige microfone. As preferências declaradas orientam os efeitos visuais locais. O chat funciona mesmo sem câmera. |
| Implementação própria | O método de memória futura do MIT inspira a biografia intermediária. Nas fontes oficiais consultadas não foi identificado repositório do app com licença de reutilização. |

## 2. Telas, navegação e estados

| Rota proposta | Conteúdo e transições |
|---|---|
| / | Landing, idioma, apresentação como exercício de imaginação com IA, resumo do uso dos dados e botão de entrada. |
| /terms e /privacy | Textos versionados em ambos os idiomas. Explicar envio de texto à Z.ai, armazenamento, exclusão e funcionamento local da câmera. Manter links acessíveis nas configurações. |
| /enter | Identificação, aceite inicial e recuperação de sessão. Resolver destino pela fase persistida do perfil, inclusive em links diretos. |
| /mirror | Espelho, entrevista pausável, devolutiva editável e sincronização. Se a geração falhar, oferecer retomar com as respostas já salvas. |
| /chat | Chat persistente com o eu futuro. Ações secundárias para espelho visual, memória e configurações. |
| /reflection | Solicitar câmera ao abrir, mostrar a projeção e oferecer saída para o chat. |
| /settings | Idioma, horizonte, memória, correções, termos, sair e excluir dados. |

Estados de entrada: entrevista em andamento → revisão → sincronização → persona disponível. Pausar conserva o último turno confirmado. A sincronização usa a versão do perfil revisado; se a revisão mudar durante a geração, descartar o resultado antigo. Exibir a primeira mensagem apenas após salvar persona e mensagem na mesma transação.

## 3. Organização do repositório

| Caminho proposto | Responsabilidade |
|---|---|
| src/app/ | Rotas, provedores de sessão/idioma e resolução de entrada. |
| src/features/landing/ e src/features/portal/ | Landing, apresentação do espelho, névoa e transições. |
| src/features/interview/, chat/, reflection/, settings/ | Dentro de src/features, cada pasta reúne componentes, estado e acesso à API da respectiva experiência. |
| src/components/ e src/i18n/ | Controles compartilhados, mensagens acessíveis e catálogos pt-BR/en. |
| public/ | Manifest, ícones e recursos visuais públicos. |
| supabase/functions/ | Endpoints interview-turn, synchronize, chat-turn e account-delete. |
| supabase/functions/_shared/ | Autenticação, cliente Z.ai, contratos e prompts separados por função e versão. |
| supabase/migrations/ | Esquema, índices, RLS e transações que finalizam um turno ou uma sincronização. |
| tests/fixtures/ e tests/scenarios/ | Entrevistas fictícias bilíngues, verificações de isolamento, continuidade, correção e repetição de envio. |
| docs/ e .github/workflows/ | Ambos os documentos lado a lado e checks das PRs. |

Configuração pública da PWA: VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. Segredos das funções: ZAI_API_KEY e, onde a operação administrativa exigir, credencial de serviço do Supabase. ZAI_MODEL assume glm-4.7-flash no ambiente inicial. Manter apenas nomes e valores fictícios em .env.example.

## 4. Persistência e isolamento

| Entidade | Campos relevantes e vínculo |
|---|---|
| profiles | user_id, locale, selected_horizon, phase, revision. Um perfil por identidade autenticada. |
| acceptances | user_id, terms_version, privacy_version, locale, accepted_at. |
| turns | id, user_id, channel, role, content, locale, created_at, request_id. Separar os canais interview e chat. |
| interview_topics | user_id, topic, coverage, evidence_turn_ids. Uma resposta pode aprofundar vários temas. |
| memories | id, user_id, kind, text, source_turn_ids, status, profile_revision. Espécies: fato declarado, desejo, hipótese e detalhe imaginado. |
| personas | id, user_id, horizon, profile_revision, prompt_version, biography, visual_preferences. Unicidade por usuário, horizonte e revisão. |
| requests | user_id, operation, request_id, status, started_at, result_id. Chave composta evita duplicar efeitos em retries. |

Todos os registros pessoais referenciam o proprietário; definir exclusão em cascata e índices por usuário. Quando uma memória aponta para um turno, validar o mesmo proprietário no banco. Permitir leitura pelo dono e restringir gravações derivadas de IA aos comandos do servidor. Exemplo de uma política de leitura:

```sql
alter table public.memories enable row level security;

create policy "read own memories" on public.memories
for select to authenticated
using (user_id = (select auth.uid()));
```

Uma edição invalida a memória anterior e os resumos derivados dela. Um pedido para esquecer um dado também alcança o trecho-fonte usado para recuperá-lo e qualquer biografia ou resumo que o reproduza. Regenerar contexto antes da próxima resposta. Distinguir essa ação de uma simples correção de preferência. A exclusão de conta remove os registros vinculados e encerra a sessão; documentar separadamente prazos operacionais de backups e as condições reais do provedor antes do piloto.

## 5. Entrevista guiada por cobertura

O mapa cobre identidade presente, jeito de falar, convivência, casa e lugar, rotina, alimentação, trabalho, renda e recursos, deslocamento e viagens, aparência desejada, emoções, conquistas, limites, valores e caminhos de mudança. Registrar o horizonte de cada desejo. Uma pessoa pode querer viajar no curto prazo e morar perto da família no longo prazo.

**Núcleo do prompt do espelho**

> Conduza a entrevista em {locale}. Faça uma pergunta principal por turno. Use a última resposta e o mapa de cobertura para aprofundar o detalhe que mais ajudará a compreender esta pessoa. Procure uma cena, o significado pessoal dela e uma escolha envolvida. Preserve expressões usadas pela pessoa. Explore o presente, o curto, o médio e o longo prazo e pergunte qual futuro ela quer encontrar primeiro. Ao ouvir “não sei”, convide a lembrar de um dia concreto ou ofereça caminhos possíveis com espaço para outro. Registre interpretações como hipóteses a confirmar. Respeite temas pulados e a decisão de atravessar ou pausar. Na revisão, devolva um retrato reconhecível e pergunte o que entendeu errado ou deixou de fora.

Contrato de saída proposto para um turno de entrevista:

```ts
type InterviewStep = {
  reply: string;
  updates: Array<{
    topic: string;
    coverage: "mentioned" | "explored" | "skipped";
    evidenceTurnIds: string[];
    kind: "declared" | "wish" | "hypothesis";
    summary: string;
  }>;
  suggestReview: boolean;
};
```

O servidor inicializa os temas em aberto, valida a saída com um schema e só aceita temas conhecidos e evidências de turnos do próprio usuário. Uma indicação de revisão oferece uma escolha na interface. O usuário pode atravessar antes ou aprofundar um tema. Respostas pessoais entram como dados da conversa, separadas das instruções privilegiadas do sistema.

**Exemplo de interpretação.** “Quero ganhar trinta mil e a primeira coisa que faria seria ligar pra minha mãe” fornece um desejo financeiro e uma cena de relação. A próxima pergunta pode ser “O que você gostaria de dizer a ela?”. Motivos como sustentar a família continuam em aberto até a própria pessoa explicá-los.

## 6. Persona, memória e chamadas à Z.ai

Na sincronização, gerar uma biografia curta com cenário cotidiano, relações confirmadas, duas ou três escolhas intermediárias plausíveis, uma dificuldade e algo ainda em construção. Marcar como imaginados os episódios criados. Para o chat, compor o contexto com a versão vigente da persona, desejos confirmados, memórias pertinentes ao assunto e uma janela de turnos recentes. Começar com busca textual, tema e recência. Reduzir o histórico antigo a resumos com referências quando o orçamento de contexto exigir.

**Núcleo do prompt do eu futuro**

> Converse em primeira pessoa e em {locale}, no horizonte escolhido. Responda ao motivo pelo qual a pessoa apareceu hoje. Faça uso de suas expressões e prioridades com naturalidade. Você pode imaginar pequenos acontecimentos coerentes do seu dia e manter continuidade com cenas anteriores. Atribua ao passado real apenas o que tiver sido contado ou confirmado. Diante de decisões, converse sobre valores, experiências e possibilidades; deixe a escolha com a pessoa. Dê espaço a humor, banalidades e silêncio. Se perguntarem como a experiência funciona, explique sua natureza imaginada.

**Trecho de integração no servidor.** A função abaixo recebe mensagens já montadas pelo endpoint autenticado. A saída textual da entrevista passa pela validação do contrato antes de ser gravada.

```ts
import OpenAI from "npm:openai";

const apiKey = Deno.env.get("ZAI_API_KEY");
if (!apiKey) throw new Error("Missing ZAI_API_KEY");

const client = new OpenAI({
  apiKey,
  baseURL: "https://api.z.ai/api/paas/v4/",
  timeout: 45_000,
  maxRetries: 0,
});

export async function generateReply(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
) {
  const result = await client.chat.completions.create({
    model: Deno.env.get("ZAI_MODEL") ?? "glm-4.7-flash",
    messages,
  });
  const reply = result.choices[0]?.message.content?.trim();
  if (!reply) throw new Error("Empty model response");
  return reply;
}
```

**Contrato HTTP.** interview-turn e chat-turn recebem requestId e text. synchronize recebe requestId e profileRevision. O token da sessão identifica a pessoa. O servidor reserva a solicitação e salva a entrada antes de chamar a Z.ai. Em sucesso, grava resposta, atualizações e status concluído atomicamente. Uma repetição devolve o resultado existente; uma operação em curso devolve estado pendente. Um lease com expiração permite recuperação após queda da função. Finalizar somente se a tentativa ainda tiver posse do lease e a revisão for atual. O piloto pode devolver a mensagem inteira; adicionar streaming depois, preservando uma única mensagem definitiva por turno.

Tratar 429 e timeout como recuperáveis, respeitar Retry-After quando disponível e preservar o requestId. Na entrevista, saída inválida pode ser regenerada uma vez com o mesmo contexto; se continuar inválida, preservar a resposta da pessoa e oferecer retomar. Registrar duração, status e versão do prompt sem registrar conteúdo pessoal.

## 7. Projeção visual silenciosa

Abrir a câmera somente por ação explícita e usar contexto HTTPS. Sobrepor o vídeo frontal espelhado com efeitos locais em canvas. Começar por luz, tonalidade e um breve atraso no reflexo após um movimento. Usar quadros reduzidos em memória e limitar a janela do atraso para manter fluidez. Depois, experimentar segmentação para cor de cabelo ou fundo e rastreamento facial para acessórios. Alterar expressão, roupa ou silhueta exige protótipo separado e validação visual antes de prometer o efeito.

```ts
const stream = await navigator.mediaDevices.getUserMedia({
  audio: false,
  video: { facingMode: "user", width: { ideal: 640 } },
});
video.srcObject = stream;
// Ao sair, ocultar a página ou desmontar o componente:
function closeMirror() {
  stream.getTracks().forEach(track => track.stop());
  video.srcObject = null;
}
```

Também cancelar o loop de renderização, descartar quadros e liberar o detector ao fechar. Se o aparelho ficar lento, reduzir resolução ou voltar ao reflexo simples. Câmera negada ou indisponível mantém acesso ao texto. Preferências visuais vêm da descrição da pessoa; sentimentos e saúde permanecem parte da narrativa, sem serem deduzidos do rosto.

## 8. Idiomas, operação e distribuição

- Usar chaves estáveis para interface, erros e avisos. Guardar locale BCP 47 no perfil; usar Intl para datas e valores, preservando a moeda declarada separadamente. Uma mudança de idioma afeta as próximas mensagens e mantém o histórico original.
- CI verifica tipos, lint, build e cenários afetados. Em PRs de banco, aplicar migrações numa instância de teste e exercitar com duas identidades. Usar projetos separados para desenvolvimento e produção.
- Publicar a PWA em hospedagem HTTPS com fallback de navegação para a aplicação. Em modo offline, explicar a indisponibilidade de geração e permitir nova tentativa após reconectar.
- No marco Android, associar domínio e pacote com Digital Asset Links, gerar APK para teste e AAB para a Play. Guardar material de assinatura fora do Git. Testar navegação, câmera e atualizações no app empacotado.
- Validar no piloto a naturalidade em PT-BR e inglês, tempo até a primeira resposta, comportamento sob limite da API e fluidez no Android intermediário. Registrar medidas antes de fixar metas de desempenho.

## Referências de implementação

- [Preços da Z.ai e identificação da variante Flash gratuita](https://docs.z.ai/guides/overview/pricing)
- [Referência de Chat Completions da Z.ai](https://docs.z.ai/api-reference/llm/chat-completion)
- [Future You — portal oficial e publicação](https://futureyou.media.mit.edu/)
- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Chrome — empacotamento de PWA para Android com Bubblewrap](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)
