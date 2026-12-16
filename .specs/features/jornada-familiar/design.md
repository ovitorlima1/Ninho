# Jornada familiar — design

**Spec:** `.specs/features/jornada-familiar/spec.md` · **Contexto:** `context.md`
**Estado:** rascunho, aguardando aprovação do dono

## Abordagem

Três caminhos entregam o mesmo escopo:

| Abordagem | Como | Prós | Contras |
|---|---|---|---|
| **A. Tabelas novas `pregnancy_journeys` e `babies` (escolhida)** | Duas tabelas, rotas no singular (`/api/me/journey`), jornada embutida na resposta do workspace. | É o modelo que pré-parto, rotina e pós-parto vão usar. Nada muda em `profiles`. | Duas tabelas a mais na exportação e na exclusão. |
| B. Colunas novas em `profiles` | `birth_date`, `baby_birth_*`, `journey_status` no perfil. | Menos código agora. | Trava gêmeos, segunda gestação e cuidadores; a próxima fase teria de migrar tudo de novo. |
| C. Tabelas novas, sem embutir no workspace | Igual à A, com uma consulta própria no front. | Workspace intocado. | Uma requisição a mais no carregamento e dois estados de carregamento para o Início. |

A fica com a resposta do workspace (um carregamento só, o cache já é por `userId`) e com rotas próprias para escrever.

```mermaid
graph TD
  P[Perfil: seção Nascimento] -->|PUT /api/me/journey/birth| R[routes/journey.ts]
  P -->|POST end / resume| R
  W[GET /api/me/workspace] --> S[lib/journey-store.ts]
  R --> S
  S --> DB[(pregnancy_journeys, babies)]
  PR[PUT /api/me/profile] -->|data prevista| S
  W --> I[Início: bloco do bebê]
  W --> M[Marcos: aviso de chegada]
```

## Decisões do projeto respeitadas (STATE.md)

- Deploy por `drizzle-kit push`, sem script de dados: a jornada de conta antiga nasce na primeira leitura pela API.
- Tabelas da conta por `user_id text`, sem FK para `auth_users` (padrão das 9 tabelas). Entre as duas tabelas novas há FK `babies.journey_id → pregnancy_journeys.id ON DELETE CASCADE`.
- Exclusão de conta numa transação sobre todas as tabelas; exportação em JSON sem credenciais.
- Regra pura em arquivo sem `@workspace/db`, para o teste unitário não pedir `DATABASE_URL`.
- O `errSerializer` do logger já tira os valores das consultas do Drizzle; mesmo assim, as rotas novas logam só o evento.

## Reuso

| O quê | Onde | Uso |
|---|---|---|
| `isoDate` (validação de data) | `lib/db/src/schema/profiles.ts` | Mesma regra para a data de nascimento; passa a ser exportado. |
| `requireAuth` e padrão de rota | `api-server/src/middlewares/requireAuth.ts`, `routes/me.ts` | Mesma forma de pegar `res.locals.userId` e responder erro em pt-BR. |
| `firstIssueMessage` | `api-server/src/lib/validation.ts` | Mensagem do primeiro erro do Zod. |
| `ensureUserInitialized` | `api-server/src/lib/seed.ts` | Garante perfil antes de criar a jornada. |
| `calcGestation`, `ArrivalNotice` | `ninho/src/lib/gestation.ts`, `features/timeline/arrival-notice.tsx` | O aviso ganha a ação "Registrar nascimento". |
| `useWorkspace`, query key do workspace | `features/workspace/use-workspace.ts` | Mutations invalidam a mesma chave. |
| Modais e campos existentes | `features/checklist/item-modals.tsx`, `components/` | Mesmo padrão de diálogo, foco e erro em texto. |
| Tokens Bento | `src/styles/tokens.css` | Bloco do bebê com o par lilás já usado no bloco das semanas. |

## Dados

```ts
// lib/db/src/schema/journeys.ts
export const JOURNEY_STATUSES = ["gestating", "born", "ended"] as const;

pregnancy_journeys {
  id serial pk
  user_id text not null
  status text not null default 'gestating'   // check in JOURNEY_STATUSES
  due_date text null                          // "YYYY-MM-DD", cópia da data do perfil enquanto gestating
  ended_at timestamp null                     // preenchido em `ended`, limpo ao retomar
  archived_at timestamp null                  // reservado para segunda gestação; sempre null nesta fase
  created_at, updated_at timestamp not null default now()
}
unique index pregnancy_journeys_user_active_idx on (user_id) where archived_at is null
index pregnancy_journeys_user_id_idx on (user_id)

babies {
  id serial pk
  journey_id integer not null references pregnancy_journeys(id) on delete cascade
  user_id text not null
  display_name text not null                  // 1..120
  birth_date text not null                    // "YYYY-MM-DD", data civil
  birth_time text null                        // "HH:MM", hora civil
  birth_weight_g integer null                 // 300..7000
  birth_length_mm integer null                // 200..650
  created_at, updated_at timestamp not null default now()
}
unique index babies_journey_id_idx on (journey_id)   // um bebê por jornada nesta fase (JF-03)
index babies_user_id_idx on (user_id)
```

Esquemas Zod no mesmo arquivo:

- `birthInputSchema`: `{ displayName, birthDate, birthTime?, birthWeightG?, birthLengthCm? }`. Objeto **sem** `.strict()`, montado só com os campos acima, então `id`, `journeyId`, `babyId` e `ownerUserId` somem (JF-19). `birthLengthCm` aceita número com até 1 casa e vira milímetros na rota.
- Os limites de data (futuro e 3 anos) ficam numa regra pura, porque dependem de "hoje".

## Componentes

### `lib/db/src/schema/journeys.ts`
- Tabelas, tipos `Journey`, `Baby`, `JourneyStatus`, `birthInputSchema`. Exportado em `schema/index.ts`.

### `api-server/src/lib/journey-rules.ts` (pura)
- `isJourneyEnabled(env): boolean` — `env.NINHO_JORNADA === "1"`.
- `birthDateProblem(birthDate, now): "future" | "too_old" | null` — futuro = depois do dia UTC de amanhã; antigo = antes de hoje menos 3 anos.
- `canTransition(from, action): boolean` — `register` vale de `gestating`, de `born` (correção) e de jornada inexistente; `end` só de `gestating`/inexistente; `resume` só de `ended`.
- `lengthCmToMm(cm): number`, `toJourneyView(journey, baby)`: a forma devolvida ao front (sem `userId`).

### `api-server/src/lib/journey-store.ts`
- `findActiveJourney(db, userId)`.
- `ensureJourney(userId): Promise<JourneyView | null>` — sem jornada e com data prevista no perfil: `INSERT … ON CONFLICT DO NOTHING` no índice parcial e lê de novo (JF-15, duas leituras simultâneas).
- `registerBirth(userId, input)` — transação: cria a jornada se faltar (`born`, `due_date` do perfil ou nulo), recusa `ended` com 409, faz upsert do bebê por `journey_id`, marca `born`, grava `profiles.baby_name`.
- `endJourney(userId)`, `resumeJourney(userId)`.
- `syncDueDate(tx, userId, dueDate)` — chamada pelo `PUT /profile` quando a jornada está `gestating`.

### `api-server/src/routes/journey.ts`
Montado em `/me` antes de `meRouter`, com `requireAuth` e um guard que responde 404 quando `isJourneyEnabled` é falso.

| Rota | Resposta |
|---|---|
| `GET /api/me/journey` | 200 `{ journey: JourneyView \| null }` |
| `PUT /api/me/journey/birth` | 200 `{ journey }`; 400 validação; 409 jornada `ended` |
| `POST /api/me/journey/end` | 200 `{ journey }`; 409 `born` |
| `POST /api/me/journey/resume` | 200 `{ journey }`; 409 se não está `ended` |

`JourneyView = { status, dueDate, endedAt, baby: { displayName, birthDate, birthTime, birthWeightG, birthLengthCm } | null }`. Sem ids: o front não precisa deles e eles não vão para a URL.

Logs: `req.log.info({ event: "journey_birth_registered" })` e equivalentes, sem campos do bebê. Erros: `req.log.error({ err }, "journey error")`.

### Alterações em rotas existentes
- `routes/me.ts` `GET /workspace`: inclui `features: { journey: boolean }` e, quando ligado, `journey: await ensureJourney(userId)`.
- `routes/me.ts` `PUT /profile`: com jornada ligada e `dueDate` no corpo, chama `syncDueDate` na mesma transação.
- `routes/account.ts`: exportação ganha `journey` e `baby` (sem `userId`); exclusão apaga `babies` e `pregnancy_journeys` antes de `profiles`.
- `routes/index.ts`: monta `journeyRouter`.

### Front
- `ninho/src/lib/baby-age.ts` (pura): `babyAgeLabel(birthDate, today): string` pelas regras da spec; `todayIso(now)` na data local.
- `ninho/src/lib/api.ts`: tipos `ServerJourney`, `Workspace.features`, `Workspace.journey`; `registerBirth`, `endJourney`, `resumeJourney`.
- `features/journey/birth-dialog.tsx`: diálogo de registro e correção (nome, data, hora, peso, comprimento), com o título "O bebê chegou?" do mockup 04, erro junto do campo, `max` da data = hoje local.
- `features/journey/birth-section.tsx`: seção "Nascimento" do Perfil — botão "Registrar nascimento" ou resumo com "Corrigir dados"; link "Encerrar o acompanhamento da gestação" e o estado "Acompanhamento encerrado" com "Retomar".
- `features/journey/end-journey-dialog.tsx`: confirmação neutra.
- `features/journey/baby-card.tsx`: bloco do Início "Olá, {nome}!" com a idade, no lugar do bloco de semanas.
- `features/overview/overview-panel.tsx` e `features/timeline/timeline-panel.tsx`: escolhem entre semanas, bebê ou nada pelo estado da jornada; o aviso de chegada ganha o botão "Registrar nascimento", que abre o Perfil com o diálogo aberto (`/profile?nascimento=1`).
- `features/workspace/use-workspace.ts`: mutations invalidam `["workspace", userId]`. Na troca de conta o cache já é por `userId` e o logout limpa o `queryClient` (conferir na tarefa).

Com `features.journey` falso nada disso aparece: a seção não é montada e o Início usa o caminho de hoje.

## Riscos e cuidados

| Risco | Mitigação |
|---|---|
| `drizzle-kit push` e índice parcial | Testar `pnpm --filter @workspace/db push` numa base com dados antigos (E2E e dev) antes do PR; registrar no SUMMARY. |
| Valor do bebê em mensagem de erro do banco | O `errSerializer` já redige `params`; as rotas novas não logam corpo. Teste: log da rota com corpo inválido não contém o nome. |
| `workspace-page.tsx` grande e acoplado | Mudanças só nos painéis e num componente novo; nada de reorganizar a página. |
| Fuso na data de nascimento | Front limita pela data local; servidor tolera 1 dia à frente do UTC; idade calculada só com datas civis ao meio-dia (mesmo truque de `gestation.ts`). |
| Teste com a jornada desligada | O E2E roda com `NINHO_JORNADA=1`. O "desligado" fica coberto por teste unitário do guard e por uma passada manual com captura, registrada no SUMMARY. |
| Nome do bebê no link público | Já é público hoje via `profiles.baby_name`. Teste garante que data, hora, peso, comprimento e estado não aparecem. |
