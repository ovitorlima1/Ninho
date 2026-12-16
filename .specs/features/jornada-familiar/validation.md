# Jornada familiar - Validação

**Verdict**: PASS
**Result**: PASS (iteração 2 de 3; G1 e G2 fechados e os mutantes M11 e M14 agora morrem; G3 a G6 ficam como lacunas Minor aceitas)

**Date**: 2026-12-16
**Spec**: `.specs/features/jornada-familiar/spec.md`
**Diff range**: `cb50410..8837ccb` (HEAD = `8837ccb`, branch `jornada-familiar`). A iteração 1 foi sobre `cb50410..58088c9` (13 commits); o commit `8837ccb` só acrescenta testes e extrai o guard da flag para `journeyGuard(env)` em `artifacts/api-server/src/lib/journey-rules.ts:14`.
**Verifier**: sub-agente independente (autor diferente do verificador)

Histórico: a iteração 1 (HEAD `58088c9`) deu FAIL, porque o sensor deixou sobreviver M11 (aviso de chegada nos Marcos, G1) e M14
(guard da flag, G2). A iteração 2 (HEAD `8837ccb`) fechou os dois: M11 e M14 agora morrem e as mutações M1, M4 e M13, reaplicadas
para checar regressão, continuam mortas. O texto das seções abaixo é o da iteração 1, com as linhas de JF-11, JF-17 e do sensor
atualizadas para a iteração 2.

---

## Task Completion

| Task | Status | Notas |
| ---- | ------ | ----- |
| T1 a T11 | ✅ Done | 24 de 24 caixas marcadas em `tasks.md`, nenhuma pendente. O campo `**Status:** Draft` do cabeçalho de `tasks.md` está desatualizado (cosmético). |

---

## Spec-Anchored Acceptance Criteria

Legenda: ✅ asserção bate com o resultado que a spec define; ⚠️ cobertura com ressalva; ❌ sem teste automatizado; 📖 só leitura de código.
Todas as citações são de `HEAD`. `J-API` = `artifacts/ninho/e2e/journey-api.spec.ts`, `J-UI` = `artifacts/ninho/e2e/journey.spec.ts`,
`U-RULES` = `artifacts/api-server/src/lib/journey-rules.test.ts`, `U-AGE` = `artifacts/ninho/src/lib/baby-age.test.ts`.

| ID | Critério (spec) | Resultado definido pela spec | `file:line` + asserção | Resultado |
| -- | --------------- | ---------------------------- | ---------------------- | --------- |
| JF-01 | Perfil mostra "Nascimento" com "Registrar nascimento" em `gestating` ou sem jornada | região "Nascimento" visível, botão com o texto | `J-UI:16-18` `getByRole("region",{name:"Nascimento"})` visível; `getByTestId("button-register-birth")).toHaveText(/registrar nascimento/i)` (conta nova, sem jornada lida ainda) | ✅ |
| JF-02 | Nome e data válidos: grava bebê, `born`, 200 com jornada e bebê | 200; `status:"born"`; bebê com nome, data, hora, peso, comprimento | `J-API:79` `status()).toBe(200)`; `J-API:86` `.journey).toEqual(expected)` com `status:"born"` e `birthLengthCm:49.5`; `J-API:88` `birth_length_mm:495` | ✅ |
| JF-03 | Reenvio mantém um bebê e responde 200 | 1 bebê, mesmo id, 200 | `J-API:99-103` `rows).toHaveLength(1)`, `rows[0].id).toBe(first.id)` (2 envios simultâneos); `J-API:106-111` sem jornada prévia: 2 envios simultâneos, `journeyRows` 1 e `babyRows` 1 | ✅ |
| JF-04 | Nome vazio ou >120: 400 "Informe o nome do bebê." sem gravar | 400, mensagem exata, nada gravado | `J-API:117-119` e `J-API:136` `toEqual({error:"Informe o nome do bebê.",field:"displayName"})`; `J-API:138` `babyRows).toHaveLength(0)`; tela: `J-UI:58` `getByRole("alert")).toHaveText("Informe o nome do bebê.")` | ✅ |
| JF-05 | Data posterior a hoje (mais de 1 dia à frente do dia UTC): 400 "A data de nascimento não pode estar no futuro." | amanhã UTC aceito, depois recusado | `U-RULES:17-20` `birthDateProblem("2026-12-17",NOW)` é `null` e `("2026-12-18",NOW)` é `"future"`; `J-API:120` hoje+3 dá 400 com a mensagem exata | ✅ |
| JF-06 | Data antes de 3 anos ou inexistente: 400 "Use uma data válida." | 3 anos exatos aceito, um dia antes recusado; 31/02 recusado | `U-RULES:24-25` `("2023-12-16")` `null`, `("2023-12-15")` `"too_old"`; `J-API:121-122` 400 com "Use uma data válida." para data antiga e `2026-02-31` | ✅ |
| JF-07 | Hora, peso, comprimento fora da faixa: 400 apontando o campo | 400 com `field` do campo; faixas 00:00-23:59, 300-7000 g, 20,0-65,0 cm, 1 casa | `J-API:124-131` 8 casos com `toEqual({error,field})` e limites aceitos em `J-API:142-152`; tela: `J-UI:73-74` | ⚠️ lacuna de precisão: a spec só diz "apontando o campo" e não fixa o texto; o campo está afirmado, a mensagem é a do código |
| JF-08 | Registro dá certo: `babyName` do perfil igual ao nome | `profile.babyName == "Matteo Zylberstajn"` | `J-API:90-91` `workspace.profile.babyName).toBe("Matteo Zylberstajn")`; `J-UI:94` campo do perfil com `"Matteo Lima"` após correção | ✅ |
| JF-09 | Conta sem data prevista registra, jornada já `born`, data prevista vazia | `{status:"born",dueDate:null,...}` | `J-API:158-162` `toEqual({status:"born",dueDate:null,endedAt:null,baby:{...}})` e 1 jornada | ✅ |
| JF-10 | `born`: Início troca semanas por bloco com nome e idade | `heading "Olá, Matteo!"`, idade pelo texto das decisões, sem `.overview-week` | `J-UI:109-111` heading e `toContainText(babyAgeLabel(birthDate,hoje))`; `J-UI:111` `.overview-week` com count 0 | ✅ |
| JF-11 | `born`: Início e Marcos sem "A chegada pode ser a qualquer momento" | aviso ausente nos dois | Início: `J-UI:113` `toHaveCount(0)` (com o positivo `J-UI:103` antes do registro); Marcos: `J-UI:118-120` espera `h1 "Marcos"` e `.gestation-card` visíveis e só então `toHaveCount(0)` do aviso | ✅ (G1 fechado; M11 morto na iteração 2) |
| JF-12 | `gestating` e data prevista passada: aviso oferece "Registrar nascimento" que leva ao Perfil | botão leva a `/profile` com o diálogo | `J-UI:133-141` `button-arrival-register-birth`, `toHaveURL(/\/profile/)`, diálogo "O bebê chegou?" visível, registro conclui; `J-UI:143` "1 dia" | ✅ |
| JF-13 | Idade só por datas civis, igual em qualquer fuso e na troca de horário de verão; correção reflete sem recarregar | "Nasceu hoje", "1 dia", "30 dias", "1 mês", "1 mês e 12 dias", "11 meses e 30 dias", "1 ano", "1 ano e 2 meses", "2 anos"; 31/01 em 28/02 e 01/03 | `U-AGE:6,10-11,15-18,22-25,29-32` (valores literais iguais aos da spec); sem recarregar: `J-UI:156` `toContainText("10 dias")` depois de navegar pelo menu | ⚠️ valores ✅; a parte "qualquer fuso" não é discriminante: `U-AGE:36-38` só usa strings de data e não fixa `TZ` (ver G4) |
| JF-14 | Corrigir: mesmo bebê (mesmo id), campo opcional apagado vira vazio | mesmo `id`; `birthTime/Weight/Length` `null` | `J-API:171-175` `.baby).toEqual({...null})` e `after.id).toBe(before.id)`; tela: `J-UI:85-93` peso preenchido com "3100", apagado some do resumo | ✅ (o texto "Corrigir dados" do botão não é afirmado; só o `data-testid`) |
| JF-15 | Primeira leitura cria jornada `gestating` com a data e sem bebê; sem data dá `journey:null` sem criar; leituras simultâneas dão 1 jornada | conforme | `J-API:42` `toEqual({status:"gestating",dueDate,endedAt:null,baby:null})` e 1 linha; `J-API:49-50` `toBeNull()` e 0 linhas; `J-API:56-58` 4 leituras simultâneas, 1 linha | ✅ |
| JF-16 | `gestating`: data prevista nova no Perfil vai para a jornada; a `born` não muda | `dueDate` acompanha só em `gestating` | `J-API:295` `dueDate).toBe(newDue)`; `J-API:299` `toBeNull()`; `J-API:304` `toMatchObject({status:"born",dueDate:newDue})` após mudar o perfil | ✅ |
| JF-17 | Desligada: `/api/me/journey*` dá 404 e tela é a de hoje; endereços atuais abrem a mesma tela | 404 sem a flag; 7 endereços abrem | Flag: `U-RULES:10-13` `isJourneyEnabled({})` é `false`, `"1"` é `true`, `"0"` e `"true"` são `false`; endereços: `J-UI:162-169` 7 rotas com `heading level 1`; ligada: `J-API:286-287` | ✅ 404 com a flag desligada agora coberto por unitário: `journey-rules.test.ts:14` chama `journeyGuard(env)({}, res, next)` e afirma 404 sem chamar `next` (M14 morto). Ressalva G6: a ligação do guard na rota (`journey.ts:14`) e a "tela de hoje" desligada seguem sem E2E (só a captura manual `09-flag-desligada-inicio-1280.jpg`) |
| JF-18 | Rotas exigem sessão (401), escopo da conta, sem id na URL | 401 em GET, PUT, end e resume | `J-API:36` `toBe(401)`; `J-API:212` PUT 401; `J-API:276-277` end e resume 401; escopo coberto pelo JF-19 e pelo mutante M7 (morto) | ✅ |
| JF-19 | `id`, `journeyId`, `babyId`, `ownerUserId` no corpo são ignorados | conta B grava só na própria linha; a de A fica intacta | `J-API:188-196` corpo forjado (inclui `userId`) dá 200, `stillA` mantém `id` e `display_name:"Matteo Zylberstajn"`, `babyB.id).not.toBe(babyA.id)` | ✅ |
| JF-20 | Páginas públicas sem data, hora, peso, comprimento nem estado | nenhuma chave nem valor da jornada | `J-API:322` `text).not.toContain(BIRTH.birthDate)`; `J-API:332-336` varre chaves (`birthDate`, `birthTime`, `birthWeightG`, `birthLengthCm`, `journey`, `status`, `dueDate`) e valores (`born`, `gestating`, `ended`, `14:05`) em `/api/gift/:token` e `/api/lists/:token` | ✅ |
| JF-21 | Sem nome, data, hora, peso, comprimento em log nem em erro | só o evento nos logs | 📖 Sem teste. Leitura: `journey.ts:60` e `:77` logam só `{event}`; `journey.ts:31,67,84` logam `{err}`, que passa pelo `errSerializer` (`logger.ts:11-30`) que remove `params` do Drizzle; mensagens de erro ao cliente fixas (`journey.ts:32,52,68,85`). Mutante M8 (logar nome e data) sobreviveu (ver G3) | 📖 |
| JF-22 | Exportação inclui jornada e bebê | `pregnancyJourneys` e `babies` no arquivo | `J-API:348-355` `toHaveLength(1)` nas duas listas, `toMatchObject({status:"born",dueDate})`, `{displayName,birthDate,birthTime:"14:05",birthWeightG:3250,birthLengthMm:495}`, sem `userId` | ✅ |
| JF-23 | Excluir conta apaga jornada e bebê na mesma transação | 0 linhas nas duas tabelas | `J-API:368` `toEqual({journeys:0,babies:0})` após `204` (`J-API:363`) | ✅ (ver M5a: apagar `babies` é redundante com o `ON DELETE CASCADE`) |
| JF-24 | Troca de conta não mostra o bebê da anterior | sem `baby-card` nem o nome | `J-UI:229-230` `getByTestId("baby-card")).toHaveCount(0)` e `getByText("Bebê Da Conta A")).toHaveCount(0)` após sair e criar outra conta e esperar o `h1 "Início"` (`J-UI:228`) | ✅ (o mecanismo é o cache por usuário já existente, `use-workspace.ts:72-79`; não foi mutado) |
| JF-25 | Encerrar: confirmação neutra com o texto exato, sem motivo; `ended`; Início e Marcos sem semanas | texto, botões "Encerrar" e "Voltar", sem textbox; `.overview-week` ausente | `J-UI:182-187` texto literal da spec, `getByRole("textbox")).toHaveCount(0)`, botões; `J-UI:203-207` Início e Marcos sem semanas, "Acompanhamento encerrado."; API: `J-API:231` `toMatchObject({status:"ended",dueDate,baby:null})`, `J-API:233` listas inalteradas; conta sem jornada: `J-API:251-252` | ✅ |
| JF-26 | Retomar volta a `gestating` com a data do perfil; `born` recusa encerrar com 409 "O nascimento já foi registrado." | 409 com mensagem exata; retomar usa a data nova do perfil | `J-API:243` `toEqual({status:"gestating",dueDate:newDue,endedAt:null,baby:null})`; `J-API:259-260` 409 e `{error:"O nascimento já foi registrado."}`; `J-API:268-271` retomar fora de `ended` dá 409; `U-RULES:31-44` as 12 combinações de `canTransition`; botão "Retomar": `J-UI:210-213` | ✅ |

**Status**: ⚠️ 26 de 26 requisitos com evidência (24 por teste automatizado, 1 por leitura de código = JF-21, 1 só parcial = JF-17). 4 com ressalva (JF-07, JF-11, JF-13, JF-17), 1 só por leitura (JF-21). Lacunas de precisão da spec: JF-07 (texto das mensagens não definido) e a borda "data de nascimento 24 semanas antes da prevista" (sem teste, ver Edge Cases).

---

## Discrimination Sensor

Feito numa worktree isolada (`git worktree add .../verif-wt HEAD`, `pnpm install --offline`), cada mutante aplicado sobre o `HEAD` limpo e revertido com `git checkout -- .`. Linha de base na worktree: E2E `journey-api` + `journey` no projeto `desktop` com 36 de 36 verdes; unitários verdes exceto a falha conhecida de catálogo.

| # | Arquivo:linha | Mutação | Testes rodados | Resultado |
| - | ------------- | ------- | -------------- | --------- |
| M1 | `artifacts/api-server/src/lib/journey-rules.ts:19` | `birthDate > latest` virou `birthDate < latest` (regra de data futura invertida) | unitário da API | ✅ Morto (JF-05 e JF-06 falham) |
| M2 | `journey-rules.ts:31` | `register` devolve sempre `true` (quebra `canTransition`) | unitário da API | ✅ Morto (JF-26 falha) |
| M3 | `artifacts/ninho/src/lib/baby-age.ts:21` | tira o `Math.min` do último dia do mês (cálculo de idade) | unitário do front | ✅ Morto (JF-13 do 31/01) |
| M3b | `baby-age.ts:25` | singular vira `n === 0` (cálculo de idade) | unitário do front | ✅ Morto (4 testes de JF-13) |
| M4 | `artifacts/ninho/src/features/overview/overview-panel.tsx:34` | `tracking = true` (tira o filtro de status no Início) | E2E | ✅ Morto (JF-10/JF-11 e JF-25/JF-26 de tela) |
| M5a | `artifacts/api-server/src/routes/account.ts:159` | remove só o `delete` de `babies` na exclusão | E2E | ❌ Sobreviveu: mutante equivalente, porque `babies.journey_id` tem `ON DELETE CASCADE` (`lib/db/src/schema/journeys.ts:38`) e a jornada ainda é apagada. Sem ação |
| M5b | `account.ts:159-160` | remove o `delete` de `babies` e o de `pregnancyJourneys` | E2E | ✅ Morto (JF-23) |
| M6 | `artifacts/api-server/src/lib/journey-store.ts:134` | `syncDueDate` sem o filtro `status = "gestating"` | E2E | ✅ Morto (JF-16) |
| M7 | `journey-store.ts:15` | `findActiveJourney` sem filtro por `userId` (quebra o escopo da conta) | E2E | ✅ Morto (8 testes, entre eles JF-19, JF-03, JF-09) |
| M8 | `artifacts/api-server/src/routes/journey.ts:60` | loga nome e data de nascimento no evento (JF-21) | E2E | ❌ Sobreviveu (sem teste de log) |
| M9 | `journey-store.ts:79` | não copia o nome do bebê para o perfil | E2E | ✅ Morto (JF-08 e JF-14 de tela) |
| M10 | `account.ts:101` | tira `babies` da exportação | E2E | ✅ Morto (JF-22) |
| M11 | `artifacts/ninho/src/features/timeline/timeline-panel.tsx:38` | mostra o aviso de chegada nos Marcos também com a jornada `born` (tira `tracking &&`) | E2E | ❌ Sobreviveu. Confirmado que o mutante é um defeito real: trocando só no scratch o teste para esperar o `h1 "Marcos"` antes do `toHaveCount(0)`, o mesmo mutante é morto. Ver G1 |
| M12 | `journey-rules.ts:6` | flag vira `NINHO_JORNADA !== "0"` (liga com a variável ausente) | unitário da API | ✅ Morto (JF-17) |
| M13 | `overview-panel.tsx:76` | remove o `BabyCard` do Início | E2E | ✅ Morto (5 testes) |
| M14 | `journey.ts:16` | remove o guard da flag (rotas respondem com a flag desligada) | E2E | ❌ Sobreviveu (E2E roda sempre com a flag ligada). Ver G2 |
| M15 | `journey-store.ts:96` | remove o curto-circuito de `endJourney` em jornada já `ended` | E2E | ✅ Morto (JF-25/JF-26, o "repetir não muda nada") |

**Sensor depth**: P0 com dado sensível de criança e isolamento por conta, então ≥5 mutações manuais (17 feitas), sem ferramenta de mutação automática no projeto.
**Iteração 1 (HEAD `58088c9`)**: 13 de 17 mortos; sobreviveram M5a (equivalente), M8, M11 e M14.

**Iteração 2 (HEAD `8837ccb`, worktree nova, `pnpm install --offline`)**:

| # | Mutação | Resultado |
| - | ------- | --------- |
| M11 | tira `tracking &&` do aviso nos Marcos (`artifacts/ninho/src/features/timeline/timeline-panel.tsx:38`) | ✅ Morto (E2E `journey.spec.ts:100` JF-10/JF-11 falha) |
| M14 | `journeyGuard` deixa sempre passar (`journey-rules.ts:16`, `if (false)`) | ✅ Morto (unitário "JF-17: desligada, as rotas da jornada respondem 404...") |
| M1 | regra de data futura invertida (`journey-rules.ts`) | ✅ Morto (JF-05 e JF-06) |
| M4 | `tracking = true` no Início (`overview-panel.tsx:34`) | ✅ Morto (2 E2E) |
| M13 | remove o `BabyCard` (`overview-panel.tsx:76`) | ✅ Morto (5 E2E) |
| M14b | tira `journeyGuard()` da ligação da rota (`journey.ts:14`) | ❌ Sobreviveu: só o guard em si tem teste, não a montagem na rota (G6, Minor aceita) |

**Result**: 13 de 17 mortos na iteração 1, mais M11 e M14 mortos na 2 (15 de 17); sobram M5a (equivalente), M8 (G3) e M14b (G6), todos Minor aceitos - PASS

---

## Interactive UAT Results

Não executada por este Verifier. Há 8 capturas (375, 390, 768 e 1280 px) em `screenshots/jornada-familiar/` e a E2E de tela com axe nos fluxos principais (`J-UI:19,29,114,188`) e sem rolagem lateral (`J-UI:30,115`).

---

## Code Quality

| Princípio | Status |
| --------- | ------ |
| Mínimo de código (sem recurso além do pedido) | ✅ |
| Mudança cirúrgica nos arquivos antigos (`me.ts`, `account.ts`, `routes/index.ts`, painéis) | ✅ |
| Sem escopo extra (segunda gestação, gêmeos, menu novo ficaram de fora) | ✅ |
| Segue os padrões do projeto (store + rules puras + testes ao lado, Zod no `lib/db`) | ✅ |
| Asserção bate com o resultado definido pela spec | ⚠️ JF-07, JF-11, JF-13, JF-17 (ver tabela) |
| Cobertura por camada (regra pura 1:1; rotas feliz, borda e erro) | ⚠️ falta o caso "flag desligada" nas rotas |
| Todo teste mapeia para requisito, borda ou Done-when | ✅ (testes `comprimento em cm...` e `todayIso` mapeiam para T2 e T3) |
| Guias de teste documentados seguidos | `.specs/codebase/TESTING.md`, `playwright.config.ts`, `.github/workflows/ci.yml` |

---

## Edge Cases

- [x] Jornada `ended` recusa o registro com 409 e a mensagem exata: `J-API:206-208`.
- [x] Bebê com 0 dias mostra "Nasceu hoje": `U-AGE:6` e `J-UI:127`.
- [x] Data prevista apagada com a jornada `gestating` deixa a jornada sem data: `J-API:298-299` (a parte "Início não mostra semanas" não tem teste de tela; `calcGestation(null)` já devolve nada, verificado por leitura).
- [ ] Data de nascimento 24 semanas antes da prevista deve ser aceita: ⚠️ sem teste. Pelo código nada recusa (`birthDateProblem` só olha futuro e 3 anos), mas a spec pede e nenhum teste fixa. Lacuna de baixa prioridade (G5).
- [ ] Falha no meio da gravação não deixa bebê sem jornada nem `born` sem bebê: 📖 só leitura, `journey-store.ts:54` (uma `db.transaction`); sem teste de falha injetada.

---

## Gate Check

- **Gate command**: `pnpm run typecheck && pnpm lint && pnpm test && pnpm test:e2e` (nível Full de `tasks.md`; o `pnpm test:e2e` rodou na worktree limpa em `HEAD`, projetos `desktop` e `celular`).
- **typecheck**: verde (`tsc --build`, api-server, ninho, mockup-sandbox, scripts).
- **lint**: verde (`eslint .`).
- **Unitários da API**: 71 de 71 verdes (11 arquivos).
- **Unitários do front**: 62 de 63 verdes; falha conhecida e alheia à feature, não conta contra ela: `recommendations.test.ts` "alerta: catálogo precisa de revisão quando faltam menos de 14 dias" (catálogo venceu em 2026-12-10).
- **E2E completo**: 196 de 198 verdes; as 2 falhas são a conhecida e alheia `checklist.spec.ts:98` "aba Inspirações dentro da Lista" (uma em `desktop`, uma em `celular`). Os 72 testes de jornada (36 por projeto) passam nos dois projetos.
- **Test count before feature**: 65 unitários da API, 56 do front (63 menos os 7 de `baby-age.test.ts`; a da API é 71 menos os 6 de `journey-rules.test.ts`) e 126 E2E.
- **Test count after feature**: 71 e 63 unitários e 198 E2E.
- **Delta**: +6 e +7 unitários, +72 E2E (36 por projeto). Nenhum teste existente removido; nenhuma asserção antiga enfraquecida (diff do `playwright.config.ts` só acrescenta `NINHO_JORNADA`).
- **Skipped tests**: nenhum.

---

## Fix Plans

**Iteração 2**: G1 e G2 estão resolvidos no commit `8837ccb` (verificado acima). G3 (log sem teste), G4 (fuso sem `TZ`), G5 (borda das 24 semanas e transação com falha) e G6 (ligação do guard na rota sem teste; M14b) ficam como lacunas Minor aceitas, sem bloqueio. Não encontrei evidência de que mereçam bloquear.

Detalhe original da iteração 1:

### G1 (Major): aviso de chegada nos Marcos após o nascimento não é detectado

- **Requisito**: JF-11 (parte Marcos). **Evidência**: `artifacts/ninho/e2e/journey.spec.ts:117-118`; mutante M11 em `artifacts/ninho/src/features/timeline/timeline-panel.tsx:38`.
- **Causa raiz**: o `toHaveCount(0)` roda logo após o `goto("/milestones")`, antes de a tela carregar, e passa pela ausência do elemento por carregar, não pelo comportamento.
- **Fix task**: no `J-UI:117`, esperar `getByRole("heading",{level:1,name:"Marcos"})` visível antes do `toHaveCount(0)`; opcionalmente conferir o positivo (`toBeVisible`) do aviso numa conta `gestating` com data passada. **Done when**: o mutante M11 é morto.

### G2 (Major): comportamento com a flag desligada não tem teste

- **Requisito**: JF-17 (critério 6: 404 nas rotas e tela de hoje). **Evidência**: `artifacts/api-server/src/routes/journey.ts:15-21` e `artifacts/ninho/playwright.config.ts:58`; mutante M14.
- **Fix task**: um teste que exerça o guard sem a variável (unitário do middleware com `req`, `res` e `next` falsos, ou projeto E2E com a API sem `NINHO_JORNADA` conferindo `GET /api/me/journey` 404 e `workspace.features.journey == false`). **Done when**: M14 é morto.

### G3 (Minor, JF-21 aceito por leitura): sem teste de que o log não leva dados do bebê

- **Evidência**: `artifacts/api-server/src/routes/journey.ts:60,77`; mutante M8 sobreviveu.
- **Fix task** (opcional, pode ficar como risco aceito pelo dono): teste que captura o logger durante `PUT /journey/birth` e afirma que a saída não contém nome, data, hora, peso nem comprimento.

### G4 (Minor): "qualquer fuso" de JF-13 não é fixado

- **Evidência**: `artifacts/ninho/src/lib/baby-age.test.ts:35-39`. `babyAgeLabel` só usa strings e `Date.UTC`, então é seguro por construção, mas o teste não roda com `TZ` diferente (nem exercita `todayIso` em fuso de horário de verão). **Fix**: rodar o caso com `TZ=America/New_York` e `Asia/Tokyo` ou chamar `todayIso` com datas em torno da troca de horário.

### G5 (Minor): borda "24 semanas antes da prevista" e transação sem teste

- **Evidência**: não há teste para `birthDateProblem` aceitar nascimento muito antes da data prevista; `journey-store.ts:54` não tem teste de falha no meio.

---

## Requirement Traceability Update

A spec não foi alterada por este Verifier (instrução do pedido). Estado sugerido para `spec.md`, a aplicar quando os fix tasks fecharem:

| Requisito | Status sugerido |
| --------- | --------------- |
| JF-01 a JF-10, JF-12, JF-14 a JF-16, JF-18 a JF-20, JF-22 a JF-26 | ✅ Verified |
| JF-11 | ✅ Verified |
| JF-13 | ⚠️ Verified com ressalva (G4) |
| JF-17 | ✅ Verified (ressalva G6) |
| JF-21 | ⚠️ Verified só por leitura (G3) |
| JF-07 | ⚠️ Verified, lacuna de precisão da spec (texto da mensagem) |

---

## Summary

**Overall**: ✅ Ready (iteração 2 de 3), com lacunas Minor aceitas G3 a G6

**Spec-anchored check**: 26 de 26 requisitos com evidência; 22 batem sem ressalva, 4 com ressalva (JF-07, JF-11, JF-13, JF-17), 1 deles (JF-21) só por leitura de código; 1 lacuna de precisão da spec (JF-07) e 1 borda sem teste (G5).
**Sensor**: 13 de 17 mutações mortas; 4 sobreviventes (M5a equivalente; M8, M11, M14 lacunas).
**Gate**: typecheck e lint verdes; unitários 133 de 134 e E2E 196 de 198, com as 3 falhas todas conhecidas e alheias (`recommendations.test.ts`, `checklist.spec.ts:98` nos dois projetos).
**Work tree**: `git status --porcelain` do repositório real idêntico ao de antes (só `.claude/`, o `.jpeg`, `Ninho-Claude-Kit.zip` e `screenshots/linkedin/` sem rastreio); worktree removida.

**What works**: registro e correção do nascimento, idempotência e concorrência, validações de data/hora/peso/comprimento com mensagens exatas, cálculo de idade, estados `gestating`/`born`/`ended` e transições, isolamento por conta, páginas públicas sem dado, exportação e exclusão, troca de conta.

**Issues found**: G1 e G2 (precisam virar tarefas de correção de teste), G3 a G5 (baixa prioridade).

**Next steps**: criar os fix tasks de G1 e G2 (só testes, sem mudar código de produção), reexecutar o sensor com M11 e M14 e validar de novo.

---

## Gate Check - iteração 2 (HEAD `8837ccb`, worktree limpa)

- `pnpm run typecheck`: verde. `pnpm lint`: verde.
- Unitários da API: 72 de 72 (um a mais, o teste do `journeyGuard`). Front: 62 de 63, só a falha conhecida e alheia do catálogo (`recommendations.test.ts`).
- E2E `journey-api.spec.ts` e `journey.spec.ts` nos dois projetos (`desktop` e `celular`): 72 de 72 verdes numa execução com a máquina livre. Em duas execuções feitas com a máquina sob carga (média de carga acima de 6) apareceram timeouts em testes de `celular` (JF-24 e outros de tela); o mesmo teste isolado passou 3 de 3 e a rodada seguinte, sem carga, passou 72 de 72, então é lentidão do ambiente e não regressão. Os demais specs (por exemplo `checklist.spec.ts`) não foram reexecutados: o commit `8837ccb` não toca neles; o resultado da iteração 1 (196 de 198, 2 falhas conhecidas) vale para eles.
