# Mirror

PWA bilíngue para conversar com seu eu do futuro.

Requisitos: Node 22.18+ e npm. Execute `npm ci`, `npm run dev` e abra o endereço exibido pelo Vite. `npm run lint` e `npm run build` verificam o frontend. Para preview, use `npm run preview`. Na Netlify, use `npm run build` e publique `dist`.

[Plano](docs/Mirror-Plano.md) · [Documento técnico](docs/Mirror-Tecnico.md)

## Piloto de texto (PRs 01–06)

Sem credenciais, abra **Entrar no espelho**, leia os termos e escolha **Testar demonstração guiada**. As respostas desse modo são roteirizadas. Os dados ficam na aba até encerrar a sessão. Use esse fluxo para testar entrevista, revisão, sincronização, chat e memórias.

### Ativar o fluxo real

1. Crie um projeto Supabase e habilite login por e-mail. Em **Authentication → URL Configuration**, configure a URL do site e permita o endereço de retorno `https://seu-dominio/enter` (localmente, `http://localhost:5173/enter`).
2. Com a CLI do Supabase autenticada, execute na raiz `supabase link --project-ref SEU_PROJECT_REF`, `supabase db push` e `supabase functions deploy mirror`.
3. Configure **ZAI_API_KEY** nos secrets das Edge Functions pelo painel do Supabase. A função chama o modelo `glm-4.7-flash`. A chave fica somente no servidor. SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são fornecidas pelo runtime hospedado.
4. Copie .env.example para .env.local e preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. No serviço de hospedagem, defina essas duas variáveis no ambiente de build. Reinicie o Vite ou gere novo build.
5. Entre pelo link recebido por e-mail, confirme o aceite e faça uma entrevista. Reabra com a mesma conta para recuperar a conversa. Para validar isolamento no ambiente hospedado, repita com outra conta e confira os históricos.

### Persistência e verificação

O piloto implementa o agregado da pessoa em uma linha protegida por RLS, com estado JSONB, revisão e identificador da última solicitação. A função autentica a sessão e condiciona a escrita à revisão inicial. Uma disputa entre abas pode repetir uma chamada ao modelo, mas apenas uma atualização vence. A biografia é imaginada; as respostas e o retrato aprovado alimentam o contexto em campos separados. Correções e exclusões que afetam a persona voltam à revisão. Correções preservam mensagens antigas fora do contexto da IA; esquecer limpa o histórico derivado; a interface apresenta o alcance antes da ação.

Use Node 22.18+ para `npm test` (fixtures sem chave), `npm run lint` e `npm run build`. Os testes exercitam entrevista, persona, memórias, recusa de respostas inválidas e idioma. Valide e-mail, disponibilidade do modelo e naturalidade das conversas em ambiente hospedado com as credenciais reais.
