# Jornada familiar e nascimento

**Tamanho:** Complex. Domínio novo (gestação e bebê), duas tabelas, transições de estado, dado sensível de criança.
**Origem:** kit "Ninho — evolução familiar" (2026-12-16), RF-J01 a RF-J05, em
[`../../project/evolucao-familiar/PRODUCT-SPEC.md`](../../project/evolucao-familiar/PRODUCT-SPEC.md). O texto original
do kit está no commit `3591806`.
**Estado desta spec:** em especificação, na branch `jornada-familiar`.

## Problem Statement

Hoje o Ninho só sabe da gestação pela data prevista no perfil. Passada essa data, ele trava na semana 40 e pede para a
mãe "ajustar a data no perfil", porque não tem onde guardar que o bebê nasceu. As próximas fases (pré-parto, rotina do
bebê, pós-parto) precisam de uma gestação e de um bebê de verdade no banco. Esta fase cria essa base sem mexer no que já
funciona: listas, presentes, orçamento e marcos continuam iguais.

## Objetivos

- [ ] A mãe registra o nascimento (nome e data, com hora, peso e comprimento opcionais) e o Início passa a mostrar o bebê e a idade dele.
- [ ] A mãe pode encerrar o acompanhamento da gestação sem dizer o motivo, e desfazer isso.
- [ ] Nenhuma conta existente perde dado nem ganha nascimento inventado.

## Decisões do dono

| Data | Decisão |
|---|---|
| 2026-12-16 | **O menu continua o atual** (Início, Lista, Marcos, Orçamento, Perfil) depois do nascimento. O menu novo entra com a Rotina do bebê. |
| 2026-12-16 | **"Encerrar o acompanhamento" entra nesta fase**, no Perfil, com texto neutro, confirmação e opção de desfazer. |

## Out of Scope

| O quê | Por quê |
|---|---|
| Menu por etapa (Parto, Rotina, Descobertas, Mamãe) | Decisão do dono: entra com pré-parto e rotina-bebe. |
| Convites e papéis de cuidadores (RF-J05) | P1 do kit; exige convite, aceite e auditoria. Feature própria. |
| Segunda gestação na mesma conta | O schema já permite várias jornadas, mas a tela trata uma só. Fica para depois. |
| Gêmeos (mais de um bebê por gestação) | O registro cria um bebê por jornada. Fica para depois. |
| Idade corrigida de prematuro | O kit proíbe sem regra validada por profissional. |
| Qualquer conteúdo ou orientação clínica | Esta fase só guarda datas e medidas informadas pela mãe. |

## Assumptions & Open Questions

Decisões desta spec. Assumidas; mudar aqui se o dono discordar.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
|---|---|---|---|
| Liga e desliga | Variável `NINHO_JORNADA=1` na API. Desligada: rotas novas respondem 404 e a tela é a de hoje. | O kit pede feature flag; a produção só muda quando o dono ligar. | n |
| Uma jornada ativa por conta | No máximo uma jornada não arquivada por conta (índice único parcial). | Sem tela para segunda gestação nesta fase. | n |
| Criação da jornada em conta antiga | Criada na primeira leitura (`GET /api/me/journey`), com a data prevista do perfil e estado `gestating`, só se houver data prevista. Sem data prevista, a jornada nasce no registro do nascimento ou no encerramento. | Segue o padrão do projeto (migração pela API, porque o deploy usa `drizzle-kit push`). Não inventa gestação. | n |
| Data prevista | Continua sendo editada no Perfil. Enquanto a jornada está `gestating`, salvar o perfil copia a data para a jornada. | Um só lugar para editar; nenhuma tela nova para isso. | n |
| Nome do bebê | Obrigatório no registro, de 1 a 120 caracteres, pré-preenchido com o "nome do bebê" do perfil. Registrar ou corrigir o nascimento grava o nome também no perfil. | Evita dois nomes diferentes. O link público do enxoval já mostra esse nome hoje. | n |
| Faixa da data de nascimento | Entre 3 anos atrás e hoje. O servidor aceita até 1 dia à frente do dia UTC, por causa do fuso. | Registro tardio é comum; data futura é erro. | n |
| Hora | Opcional, `HH:MM` de 00:00 a 23:59, hora local sem fuso. | Data e hora civis do nascimento, como na certidão. | n |
| Peso | Opcional, inteiro em gramas, de 300 a 7000. | Limite só de integridade técnica, não clínico. | n |
| Comprimento | Opcional, em cm com até 1 casa decimal, de 20,0 a 65,0; guardado em milímetros. | Evita número quebrado no banco; limite técnico. | n |
| Texto da idade | Dia do nascimento: "Nasceu hoje". Antes de 1 mês civil: "N dias". De 1 a 11 meses: "M meses e D dias" (sem "e 0 dias"). Depois: "A ano(s) e M meses" (sem "e 0 meses"). Singular para 1. | Igual ao mockup 05 ("1 mês e 12 dias"); contado pela data civil, nunca por hora. Mês civil: do dia 31 para um mês sem 31, conta até o último dia. | n |
| Desfazer o nascimento | Não há. A mãe corrige os dados; para apagar, exclui a conta. | Menos caminhos de perda de dado; o kit pede "confirmar ou corrigir". | n |
| Desfazer o encerramento | Volta para `gestating` se havia data prevista. | Engano é possível; nada é apagado ao encerrar. | n |
| Encerrar depois do nascimento | Não é oferecido. | O encerramento é só da gestação. | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Registrar o nascimento ⭐ MVP

**História:** como mãe, quero registrar que o bebê nasceu, para o Ninho parar de contar semanas e passar a mostrar o bebê.

**Por que P1:** é a base das fases seguintes e corrige o aviso de "ajuste a data no perfil".

**Critérios de aceite:**

1. WHERE a jornada está ligada THEN o Perfil SHALL mostrar a seção "Nascimento" com o botão "Registrar nascimento" enquanto a jornada estiver `gestating` ou ainda não existir.
2. WHEN a mãe envia nome e data válidos THEN o sistema SHALL gravar o bebê, mudar a jornada para `born` e responder 200 com a jornada e o bebê.
3. WHEN o mesmo registro é enviado de novo (retry ou duplo clique) THEN o sistema SHALL manter um único bebê na jornada e responder 200.
4. IF o nome está vazio ou passa de 120 caracteres THEN o sistema SHALL responder 400 com "Informe o nome do bebê." e não gravar nada.
5. IF a data de nascimento é posterior a hoje (no servidor, mais de 1 dia à frente do dia UTC) THEN o sistema SHALL responder 400 com "A data de nascimento não pode estar no futuro." e não gravar nada.
6. IF a data de nascimento é anterior a 3 anos atrás ou não existe no calendário THEN o sistema SHALL responder 400 com "Use uma data válida." e não gravar nada.
7. IF hora, peso ou comprimento estão fora das faixas das decisões THEN o sistema SHALL responder 400 apontando o campo e não gravar nada.
8. WHEN o registro dá certo THEN o perfil SHALL passar a ter `babyName` igual ao nome registrado.
9. The sistema SHALL aceitar o registro numa conta sem data prevista, criando a jornada já como `born` e com data prevista vazia.

**Teste independente:** conta com data prevista → Perfil → Registrar nascimento → Início mostra o nome e "3 dias".

### P1: Ver o bebê no Início ⭐ MVP

**História:** como mãe, quero ver no Início o nome e a idade do bebê depois do nascimento.

**Critérios de aceite:**

1. WHILE a jornada está `born` o Início SHALL trocar o bloco de semanas da gestação por um bloco com o nome do bebê e a idade pelo texto das decisões.
2. WHILE a jornada está `born` o Início e os Marcos SHALL deixar de mostrar o aviso "A chegada pode ser a qualquer momento".
3. WHILE a jornada está `gestating` e a data prevista já passou, o aviso de chegada SHALL oferecer "Registrar nascimento", que leva à seção do Perfil.
4. The cálculo de idade SHALL usar só datas civis (sem hora), com o mesmo resultado em qualquer fuso e no dia de troca de horário de verão.
5. WHEN a mãe corrige a data de nascimento THEN a idade no Início SHALL refletir a data nova sem recarregar a página.

**Teste independente:** função de idade com datas fixas; E2E de registro seguido do Início.

### P1: Corrigir o nascimento ⭐ MVP

**História:** como mãe, quero corrigir nome, data, hora, peso ou comprimento se eu errar.

**Critérios de aceite:**

1. WHILE a jornada está `born` o Perfil SHALL mostrar os dados do nascimento e o botão "Corrigir dados".
2. WHEN a mãe salva a correção com dados válidos THEN o sistema SHALL atualizar o mesmo bebê (mesmo id) e responder 200.
3. WHEN a mãe apaga um campo opcional (hora, peso, comprimento) THEN o sistema SHALL gravá-lo como vazio.

### P1: Conta antiga continua igual ⭐ MVP

**História:** como mãe que já usa o Ninho, não quero que nada mude sem eu pedir.

**Critérios de aceite:**

1. The sistema SHALL manter listas, itens, presentes, orçamento, marcos e perfil idênticos ao que eram antes da primeira leitura da jornada.
2. WHEN uma conta com data prevista lê a jornada pela primeira vez THEN o sistema SHALL criar uma jornada `gestating` com essa data e nenhum bebê.
3. WHEN uma conta sem data prevista lê a jornada THEN o sistema SHALL responder `journey: null` sem criar nada.
4. WHEN duas leituras simultâneas acontecem na primeira vez THEN o sistema SHALL terminar com uma única jornada.
5. WHILE a jornada está `gestating`, WHEN a mãe salva uma data prevista nova no Perfil, a jornada SHALL passar a ter essa data.
6. WHERE a jornada está desligada (`NINHO_JORNADA` ausente) as rotas `/api/me/journey*` SHALL responder 404 e a tela SHALL ser a de hoje, sem a seção Nascimento.
7. The endereços atuais (`/dashboard`, `/checklist`, `/gifts`, `/gifts/:id`, `/recommendations`, `/milestones`, `/budget`, `/profile`) SHALL continuar abrindo a mesma tela.

### P1: Isolamento e privacidade ⭐ MVP

**Critérios de aceite:**

1. The rotas da jornada SHALL exigir sessão (401 sem sessão) e operar só sobre a jornada da conta da sessão; não recebem id de jornada nem de bebê na URL.
2. IF o corpo da requisição traz `id`, `journeyId`, `babyId` ou `ownerUserId` THEN o sistema SHALL ignorar esses campos.
3. The páginas públicas (`/api/gift/:token`, `/api/lists/:token`) SHALL não devolver data, hora, peso, comprimento nem estado da jornada.
4. The sistema SHALL não escrever nome do bebê, data, hora, peso ou comprimento em log, nem em mensagem de erro.
5. WHEN a mãe exporta os dados THEN o arquivo SHALL incluir a jornada e o bebê.
6. WHEN a mãe exclui a conta THEN o sistema SHALL apagar a jornada e o bebê na mesma transação.
7. WHEN a sessão troca de conta (sair e entrar com outra) THEN a tela SHALL não mostrar o bebê da conta anterior.

### P2: Encerrar o acompanhamento

**História:** como mãe que não vai continuar a gestação, por qualquer motivo, quero que o Ninho pare de contar semanas sem me pedir explicação.

**Critérios de aceite:**

1. WHILE a jornada está `gestating` ou ainda não existe, o Perfil SHALL mostrar o link discreto "Encerrar o acompanhamento da gestação".
2. WHEN a mãe toca no link THEN o sistema SHALL abrir uma confirmação com o texto "As semanas e os avisos de chegada deixam de aparecer. Suas listas, presentes e orçamento continuam aqui. Você pode desfazer quando quiser." e os botões "Encerrar" e "Voltar", sem pedir motivo.
3. WHEN a mãe confirma THEN a jornada SHALL passar a `ended` e o Início e os Marcos SHALL deixar de mostrar semanas, contagem de dias e aviso de chegada.
4. WHILE a jornada está `ended` o Perfil SHALL mostrar "Acompanhamento encerrado" e o botão "Retomar acompanhamento".
5. WHEN a mãe retoma THEN a jornada SHALL voltar a `gestating` com a data prevista do perfil.
6. IF a jornada está `born` THEN o sistema SHALL recusar o encerramento com 409 e "O nascimento já foi registrado.".
7. The sistema SHALL não apagar nenhum dado ao encerrar ou retomar.

**Teste independente:** encerrar → Início sem semanas → retomar → semanas de volta.

## Casos de borda

- IF a mãe tenta registrar o nascimento numa jornada `ended` THEN o sistema SHALL responder 409 com "Retome o acompanhamento antes de registrar o nascimento.".
- IF a data de nascimento é anterior à data prevista em mais de 24 semanas THEN o sistema SHALL aceitar mesmo assim (não interpreta prematuridade).
- WHEN o bebê tem 0 dias THEN o Início SHALL mostrar "Nasceu hoje".
- WHEN a data prevista é apagada no Perfil com a jornada `gestating` THEN a jornada SHALL ficar com data prevista vazia e o Início SHALL não mostrar semanas.
- IF a gravação falha no meio THEN o sistema SHALL não deixar bebê sem jornada nem jornada `born` sem bebê (uma transação).

## Dimensões implícitas

| Dimensão | Como fica |
|---|---|
| Validação e limites | JF-04 a JF-07, decisões de faixa. |
| Falha parcial | Transação única no registro e na correção (casos de borda). |
| Idempotência | `PUT` do nascimento; índice único de bebê por jornada (JF-03); criação concorrente da jornada (JF-15). |
| Autorização e limites de taxa | JF-18, JF-19. Taxa: N/A porque a rota exige sessão e não envia e-mail nem cria conta; segue o limite global atual. |
| Concorrência | Duas primeiras leituras simultâneas (JF-15); índice único parcial. |
| Ciclo de vida | Exportação e exclusão (JF-22, JF-23); encerrar não apaga. |
| Observabilidade | Log só do evento (`journey_birth_registered`, `journey_ended`), sem dado do bebê (JF-21). |
| Dependência externa | N/A porque nada sai da API. |
| Transições de estado | `gestating → born`, `gestating → ended`, `ended → gestating`; `born` é final nesta fase (JF-26, borda). |

## Requirement Traceability

| ID | História | Fase | Status |
|---|---|---|---|
| JF-01 | P1 Registrar: seção no Perfil | Design | Pending |
| JF-02 | P1 Registrar: grava e muda estado | Design | Pending |
| JF-03 | P1 Registrar: idempotente | Design | Pending |
| JF-04 | P1 Registrar: nome inválido | Design | Pending |
| JF-05 | P1 Registrar: data futura | Design | Pending |
| JF-06 | P1 Registrar: data antiga ou inexistente | Design | Pending |
| JF-07 | P1 Registrar: opcionais fora da faixa | Design | Pending |
| JF-08 | P1 Registrar: nome vai para o perfil | Design | Pending |
| JF-09 | P1 Registrar: conta sem data prevista | Design | Pending |
| JF-10 | P1 Início: bloco do bebê e idade | Design | Pending |
| JF-11 | P1 Início: aviso de chegada some | Design | Pending |
| JF-12 | P1 Início: aviso oferece registrar | Design | Pending |
| JF-13 | P1 Início: idade por data civil | Design | Pending |
| JF-14 | P1 Corrigir: mesmo bebê, opcionais apagáveis | Design | Pending |
| JF-15 | P1 Conta antiga: criação única e sem invenção | Design | Pending |
| JF-16 | P1 Conta antiga: data prevista sincronizada | Design | Pending |
| JF-17 | P1 Conta antiga: desligado = tela de hoje, rotas antigas | Design | Pending |
| JF-18 | P1 Isolamento: sessão e escopo da conta | Design | Pending |
| JF-19 | P1 Isolamento: ids no corpo ignorados | Design | Pending |
| JF-20 | P1 Privacidade: páginas públicas sem dado de nascimento | Design | Pending |
| JF-21 | P1 Privacidade: sem dado em log | Design | Pending |
| JF-22 | P1 Privacidade: exportação | Design | Pending |
| JF-23 | P1 Privacidade: exclusão | Design | Pending |
| JF-24 | P1 Privacidade: troca de conta | Design | Pending |
| JF-25 | P2 Encerrar: confirmação neutra e estado `ended` | Design | Pending |
| JF-26 | P2 Encerrar: retomar e recusa após nascimento | Design | Pending |

**Cobertura:** 26 no total, 0 em tarefas ainda.

## Critérios de sucesso

- [ ] Registro do nascimento em menos de 1 minuto no celular (375px), sem rolagem lateral.
- [ ] Zero mudança visível com `NINHO_JORNADA` desligada (E2E atual inteiro verde).
- [ ] Teste de ids forjados e de duplo envio verdes.
