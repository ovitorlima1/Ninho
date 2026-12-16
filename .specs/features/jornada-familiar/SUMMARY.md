# Jornada da família — resumo

Construída em 2026-12-16 na branch `jornada-familiar`, atrás da flag `NINHO_JORNADA=1` (API). Spec: JF-01 a JF-26.
Primeira fase do kit "evolução familiar" (`.specs/project/evolucao-familiar/`).

## O que mudou

- **Registrar o nascimento:** seção "Nascimento" no Perfil, ou o aviso de chegada ("registrar nascimento") quando a data
  prevista já passou. Nome e data são obrigatórios; hora, peso (300–7000 g) e comprimento (20–65 cm) são opcionais. O
  nome vem do "Nome do bebê" do perfil e volta para ele. Erros aparecem junto do campo, em texto.
- **Corrigir os dados:** "corrigir dados" na mesma seção. Não há "desfazer o nascimento".
- **Início:** depois do registro, bloco "Olá, {nome}!" com a idade ("Nasceu hoje", "N dias", "1 mês e 12 dias",
  "1 ano e 2 meses"); some a contagem de semanas e o aviso de chegada. O menu continua o atual (escolha do dono).
- **Encerrar o acompanhamento:** link discreto no Perfil, confirmação neutra sem pedir motivo. Encerrado, Início, Marcos
  e o cartão do Perfil não mostram semanas; listas, presentes e orçamento continuam. "Retomar acompanhamento" desfaz.
- **Flag desligada:** a API responde 404 em `/api/me/journey*`, o workspace vem com `features.journey: false` e as telas
  ficam como antes.

## Como foi feito

- Banco (só acréscimos): `pregnancy_journeys` (uma ativa por conta, índice único parcial) e `babies` (um por jornada).
  Conta antiga ganha a jornada na primeira leitura, só se já tiver data prevista; nada é inventado.
- API: `GET /api/me/journey`, `PUT /journey/birth` (idempotente, corrige), `POST /journey/end` e `/resume`. Erro 400
  com `{ error, field }`; 409 nas transições proibidas. O workspace traz a jornada; salvar a data prevista no perfil
  sincroniza a jornada gestante. Exportação inclui as duas tabelas; exclusão de conta apaga as duas.
- Log: só o nome do evento (`journey_birth_registered`, `journey_ended`, `journey_resumed`). Conferido rodando o E2E
  com o log da API ligado: nenhum nome, hora ou peso de bebê na saída.
- Links públicos (enxoval e presentes) não levam nenhum dado do nascimento — coberto por E2E que percorre o JSON.
- Front: `features/journey/` (`birth-section`, `birth-dialog`, `baby-card`, `end-journey-dialog`); idade em
  `lib/baby-age.ts` pela data civil, sem fuso.

## Verificação

- `pnpm run build`, `typecheck`, `lint`: verdes.
- Unitários: API 71/71; front 62/63 (13 novos entre regras da jornada e idade).
- E2E: 196 passaram, 2 falharam (36 cenários novos: 24 de API em `journey-api.spec.ts`, 12 de tela em
  `journey.spec.ts`, os de tela em 375 e 1280 com axe).
- **As 3 falhas não são da jornada:** o catálogo de Inspirações venceu em 2026-12-10 (`recommendations.test.ts` e
  `checklist.spec.ts` "aba Inspirações dentro da Lista", nos dois tamanhos). Dependem só da data, então falham igual na `main`. O teste pede a
  revisão da curadoria, não o afrouxamento — fica fora desta branch.
- Capturas em 375, 390, 768 e 1280px, ligada e desligada (as principais em `screenshots/jornada-familiar/`). Desligada,
  Início e Perfil iguais aos de hoje.

## No deploy

- `drizzle-kit push` aplica sem `--force` (2 tabelas novas). Testado no banco de dev.
- Para ligar: `NINHO_JORNADA=1` no serviço da API. Sem a variável, nada muda para ninguém.
- **Não conferido:** comportamento num celular real e com contas antigas de produção.
