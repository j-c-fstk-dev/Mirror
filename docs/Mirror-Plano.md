# Mirror · Plano de desenvolvimento

**Objetivo do primeiro piloto.** Entrar pelo celular, descrever um futuro com as próprias palavras e voltar no dia seguinte para conversar com alguém que ainda reconhece aquela história. O segundo marco acrescenta o reflexo silencioso da câmera. A distribuição na Play Store vem depois do teste da PWA em aparelho real.

**Descrição curta para o GitHub**

> PWA bilíngue para conversar por texto com seu eu do futuro, criado a partir de uma entrevista guiada por IA, com memória entre conversas e um espelho visual pela câmera.

## Entregas por pull request

A numeração indica ordem proposta. Cada linha corresponde a uma entrega demonstrável e a um merge independente na main. As etapas de IA começam com pessoas fictícias.

| PR e branch sugerida | O que entra | Como verificar antes do merge |
|---|---|---|
| 01 · feat/foundation | React, Vite, TypeScript, rotas, manifest, ícones, catálogos pt-BR/en, CI, estes documentos e configuração de preview | Um clone novo roda com as instruções do README. A troca de idioma persiste após recarregar. Build, tipos e lint passam sem credenciais. |
| 02 · feat/portal | Landing bilíngue, termos e privacidade, entrada do espelho com névoa, palavras legíveis, redução de movimento e navegação mobile | Da landing ao espelho em ambos os idiomas. Links diretos passam pela entrada no primeiro acesso. Com animações reduzidas, todas as ações continuam disponíveis. |
| 03 · feat/private-profile | Supabase Auth, perfil, aceite versionado, migrações, isolamento por usuário e sessão recuperável | Duas contas de teste só acessam os próprios dados. Voltar com a mesma conta restaura idioma e estado. Sair encerra acesso aos dados no aparelho. |
| 04 · feat/interview | Edge Function, GLM-4.7-Flash, mapa de cobertura, perguntas adaptativas, pular, pausar e retomar | Rodar entrevistas fictícias em PT-BR e inglês, incluindo “não sei”, recusa e uma resposta que cobre vários temas. Simular timeout e repetir envio sem duplicar a resposta. |
| 05 · feat/synchronization | Retrato textual revisável, escolha de horizonte, biografia imaginada, sincronização visual e primeira mensagem | Corrigir um detalhe antes de atravessar. Interromper a rede durante a geração e retomar com uma só persona. Primeira mensagem reflete ao menos dois detalhes confirmados e combina com o registro da pessoa. |
| 06 · feat/chat-memory | Conversa por texto, histórico, memória entre sessões, correção e exclusão de memória e conta | Abrir no dia seguinte e retomar o assunto anterior. Responder a uma pergunta banal sem impor uma tarefa. Corrigir um desejo, trocar de idioma e verificar que a persona já usa a revisão. Excluir conta de teste e verificar remoção dos dados vinculados. |
| 07 · feat/visual-mirror | Câmera frontal opcional, reflexo ao vivo, preferências visuais e um efeito sutil independente do gesto | Testar em Android intermediário. Negar permissão, sair e voltar sem interromper o chat. Ao fechar, a câmera desliga. O painel de rede não registra envio de vídeo. Verificar movimento reduzido e reflexo legível sob pouca luz. |
| 08 · release/android | Revisão do piloto, PWA instalável, telas offline, APK de teste e AAB assinado quando houver identidade de publicação | Instalar a partir da web e por APK. Testar atualização, abrir links e voltar ao chat após perder a conexão. Validar AAB na faixa de testes da Play com acesso do responsável antes de uma publicação pública. |

**Primeiro piloto de texto:** PRs 01–06. **Piloto da experiência completa no celular:** PR 07. A PR 08 depende do domínio definitivo, identificador Android e acesso às credenciais de assinatura/publicação. A chave Z.ai só é necessária para o teste real a partir da PR 04. A conta Supabase de desenvolvimento entra na PR 03.

## Roteiro de avaliação da persona

1. Criar dois perfis fictícios com o mesmo desejo de renda. Um quer ficar perto da família. O outro quer trabalhar em viagens longas. Guardar as expressões e escolhas que cada pessoa realmente usou.
2. Fazer a ambos as mesmas perguntas: “O que você está fazendo?”, “Por que escolhemos morar aí?” e “Recebi uma proposta que exige ficar longe de casa. O que pesaria pra você?”.
3. Conferir se o cotidiano é coerente, se o raciocínio respeita os valores de cada perfil e se a decisão continua com quem perguntou. Marcar qualquer fala que atribua à pessoa um acontecimento inventado.
4. Pedir uma correção, voltar em outra sessão e alternar idioma. A referência corrigida deve valer nos três cenários. Repetir com uma pessoa que preferiu pular família e finanças.

## Fluxo de trabalho no GitHub

Abrir cada branch sobre a main atualizada. Na PR, registrar o que mudou, como reproduzir a demonstração, resultados dos checks, migrações e configurações novas. Anexar captura de tela para mudanças visuais usando dados fictícios. Após verificar o aceite e cumprir as proteções existentes do repositório, fazer squash merge e iniciar a etapa seguinte a partir da nova main. Manter segredos e dados de entrevistas fora de commits, previews públicos e logs de CI.

Se uma integração externa estiver indisponível, a PR distingue teste simulado de teste real e registra o bloqueio específico. A disponibilização pública na loja é uma decisão de lançamento separada do merge da PR de empacotamento.

Detalhes de implementação e contratos em [Mirror-Tecnico.md](./Mirror-Tecnico.md).
