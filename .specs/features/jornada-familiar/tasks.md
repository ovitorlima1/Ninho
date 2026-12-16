# Jornada familiar — tarefas

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path.

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design:** `.specs/features/jornada-familiar/design.md`
**Status:** Draft

---

## Test Coverage Matrix

> Gerada do código e da spec. Guias encontrados: `package.json` (scripts), `.github/workflows/ci.yml`, `artifacts/ninho/playwright.config.ts`, `.specs/codebase/TESTING.md`. Sem meta de cobertura numérica; vale o padrão forte.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Regra pura da API | unit | Todos os ramos; 1:1 com JF-05, JF-06, JF-07, JF-17 (guard), JF-26 (transições) | `artifacts/api-server/src/lib/*.test.ts` | `pnpm test` |
| Regra pura do front | unit | Todos os ramos; JF-13 e os casos de borda de idade | `artifacts/ninho/src/lib/*.test.ts` | `pnpm test` |
| Rotas da API | e2e (Playwright `request`) | Cada rota: caminho feliz, erro de validação, 401, 409, ids forjados, idempotência | `artifacts/ninho/e2e/journey-api.spec.ts` | `pnpm test:e2e` |
| Telas | e2e (Playwright + axe) | Cada história P1/P2 pela tela, em 375 e 1280px | `artifacts/ninho/e2e/journey.spec.ts` | `pnpm test:e2e` |
| Schema | none | Só build e `push` | — | build gate |

## Gate Check Commands

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Tarefas só com teste unitário | `pnpm run typecheck && pnpm lint && pnpm test` |
| Full | Tarefas com E2E | `pnpm run typecheck && pnpm lint && pnpm test && pnpm test:e2e` |
| Build | Schema e fim da feature | `pnpm run build && pnpm lint && pnpm test && pnpm test:e2e` |

O E2E sobe a API com `NINHO_JORNADA=1` (T4 acrescenta a variável em `playwright.config.ts`).

---

## Execution Plan

### Phase 1: Base

```
T1 → T2 → T3
```

### Phase 2: API

```
T4 → T5 → T6 → T7
```

### Phase 3: Telas

```
T8 → T9 → T10
```

### Phase 4: Fechamento

```
T11
```

---

## Task Breakdown

### T1: Tabelas e esquemas da jornada

**What**: Criar `pregnancy_journeys` e `babies`, `birthInputSchema` e tipos; exportar `isoDate`; aplicar com `push` na base de dev.
**Where**: `lib/db/src/schema/journeys.ts`
**Depends on**: None
**Reuses**: `lib/db/src/schema/profiles.ts` (`isoDate`), padrão de `checklists.ts`
**Requirement**: JF-02, JF-03, JF-04, JF-07, JF-15

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Índice único parcial por conta e índice único de bebê por jornada criados
- [ ] `pnpm --filter @workspace/db push` aplica sem `--force` numa base com dados antigos
- [ ] Build gate passa

**Tests**: none
**Gate**: build

---

### T2: Regras puras da jornada na API

**What**: `isJourneyEnabled`, `birthDateProblem`, `canTransition`, `lengthCmToMm`, `toJourneyView`, com testes.
**Where**: `artifacts/api-server/src/lib/journey-rules.ts`
**Depends on**: T1
**Reuses**: padrão de `checklist-rules.ts` e seu teste
**Requirement**: JF-05, JF-06, JF-07, JF-17, JF-26

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Testes: amanhã UTC aceito, depois de amanhã recusado; 3 anos exatos aceito, um dia antes recusado; transições válidas e inválidas; flag "1" liga, ausente ou "0" desliga; 49,5 cm vira 495 mm
- [ ] Quick gate passa

**Tests**: unit
**Gate**: quick

---

### T3: Texto da idade do bebê

**What**: `babyAgeLabel(birthDate, today)` e `todayIso(now)` com testes.
**Where**: `artifacts/ninho/src/lib/baby-age.ts`
**Depends on**: T2
**Reuses**: `lib/gestation.ts` (datas ao meio-dia)
**Requirement**: JF-13

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Testes: "Nasceu hoje", "1 dia", "30 dias", "1 mês", "1 mês e 12 dias", "11 meses e 30 dias", "1 ano", "1 ano e 2 meses", "2 anos"; nascido em 31/01 visto em 28/02 e 01/03; troca de horário de verão
- [ ] Quick gate passa

**Tests**: unit
**Gate**: quick

---

### T4: Leitura da jornada, guard da flag e store

**What**: `journey-store.ts` (`findActiveJourney`, `ensureJourney`) e `GET /api/me/journey` com guard 404, montado em `routes/index.ts`; `NINHO_JORNADA=1` no E2E.
**Where**: `artifacts/api-server/src/routes/journey.ts`
**Depends on**: None (fase anterior concluída)
**Reuses**: `requireAuth`, `ensureUserInitialized`
**Requirement**: JF-15, JF-17, JF-18

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E API: 401 sem sessão; conta com data prevista recebe `gestating` sem bebê; conta sem data recebe `null`; duas leituras simultâneas deixam uma jornada (conferido no banco)
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T5: Registrar e corrigir o nascimento

**What**: `PUT /api/me/journey/birth` com `registerBirth` em transação.
**Where**: `artifacts/api-server/src/routes/journey.ts` (modify)
**Depends on**: T4
**Reuses**: `firstIssueMessage`
**Requirement**: JF-02, JF-03, JF-04, JF-05, JF-06, JF-07, JF-08, JF-09, JF-14, JF-19, JF-21

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E API: registro feliz; envio repetido mantém um bebê com o mesmo id no banco; 400 para nome vazio, data futura, data antiga, data inexistente, hora, peso e comprimento fora da faixa; `babyName` do perfil atualizado; conta sem data prevista; correção apaga opcionais; `ownerUserId`/`journeyId` no corpo não afetam outra conta; 409 com jornada `ended`
- [ ] Log da API durante os testes não contém o nome do bebê
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T6: Encerrar e retomar

**What**: `POST /api/me/journey/end` e `/resume`.
**Where**: `artifacts/api-server/src/routes/journey.ts` (modify)
**Depends on**: T5
**Reuses**: `canTransition`
**Requirement**: JF-25, JF-26

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E API: encerrar → `ended`; retomar → `gestating` com a data do perfil; 409 ao encerrar `born`; 409 ao retomar o que não está `ended`; nada apagado (listas iguais antes e depois)
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T7: Workspace, perfil, exportação e exclusão

**What**: Jornada e `features` no workspace; `PUT /profile` sincroniza a data prevista; exportação e exclusão incluem as tabelas novas.
**Where**: `artifacts/api-server/src/routes/me.ts` (modify)
**Depends on**: T6
**Reuses**: `journey-store.ts`
**Requirement**: JF-16, JF-20, JF-22, JF-23

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E API: workspace traz `features.journey` e a jornada; data prevista nova no perfil chega à jornada `gestating` e não muda jornada `born`; exportação tem jornada e bebê sem `userId`; exclusão apaga as duas tabelas; `/api/gift/:token` e `/api/lists/:token` sem data, hora, peso, comprimento e estado
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T8: Seção Nascimento e diálogo de registro

**What**: Cliente da API, `birth-section.tsx` no Perfil e `birth-dialog.tsx` (registrar e corrigir).
**Where**: `artifacts/ninho/src/features/journey/birth-dialog.tsx`
**Depends on**: None (fase anterior concluída)
**Reuses**: modais de `features/checklist/item-modals.tsx`, `useWorkspace`
**Requirement**: JF-01, JF-04, JF-14

**Tools**:

- MCP: NONE
- Skill: `frontend-design` só se faltar padrão para o diálogo

**Done when**:

- [ ] E2E tela (375 e 1280): Perfil mostra "Registrar nascimento"; nome pré-preenchido; erro em texto junto do campo; registro feliz mostra o resumo; "Corrigir dados" altera; axe sem violação
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T9: Bebê no Início e aviso de chegada

**What**: `baby-card.tsx`; Início e Marcos escolhem semanas, bebê ou nada; aviso de chegada com "Registrar nascimento".
**Where**: `artifacts/ninho/src/features/journey/baby-card.tsx`
**Depends on**: T8
**Reuses**: bloco de semanas de `overview-panel.tsx`, `ArrivalNotice`
**Requirement**: JF-10, JF-11, JF-12, JF-13, JF-17

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E tela: depois do registro o Início mostra "Olá, {nome}!" e a idade, sem semanas e sem aviso; conta com data passada vê o aviso e o botão abre o diálogo; corrigir a data muda a idade sem recarregar; endereços antigos abrem as mesmas telas
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T10: Encerrar pela tela e troca de conta

**What**: `end-journey-dialog.tsx` e estado "Acompanhamento encerrado" com "Retomar"; conferir limpeza do cache no logout.
**Where**: `artifacts/ninho/src/features/journey/end-journey-dialog.tsx`
**Depends on**: T9
**Reuses**: diálogo de `delete-account-dialog.tsx`
**Requirement**: JF-24, JF-25, JF-26

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] E2E tela: confirmação com o texto da spec; Início sem semanas; retomar devolve as semanas; sair e entrar com outra conta não mostra o bebê anterior
- [ ] Full gate passa

**Tests**: e2e
**Gate**: full

---

### T11: Capturas, SUMMARY e documentos

**What**: Capturas em 375, 390, 768 e 1280px (ligado e desligado), `SUMMARY.md`, ROADMAP e STATE.
**Where**: `.specs/features/jornada-familiar/SUMMARY.md`
**Depends on**: None (fase anterior concluída)
**Reuses**: lição "screenshot por spec temporário no E2E"
**Requirement**: JF-17

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [ ] Build gate passa e os números (testes, E2E) estão no SUMMARY
- [ ] Captura com a flag desligada igual à tela de hoje

**Tests**: none
**Gate**: build

---

## Validação das tarefas

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | início da fase 1 | ✅ |
| T2 | T1 | T1 → T2 | ✅ |
| T3 | T2 | T2 → T3 | ✅ |
| T4 | None (fase anterior) | início da fase 2 | ✅ |
| T5 | T4 | T4 → T5 | ✅ |
| T6 | T5 | T5 → T6 | ✅ |
| T7 | T6 | T6 → T7 | ✅ |
| T8 | None (fase anterior) | início da fase 3 | ✅ |
| T9 | T8 | T8 → T9 | ✅ |
| T10 | T9 | T9 → T10 | ✅ |
| T11 | None (fase anterior) | fase 4 | ✅ |
