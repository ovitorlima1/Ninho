# STATE — memória do projeto

## Decisões

| Data | Decisão | Motivo |
|---|---|---|
| 2026-09-11 | Toda feature/bug passa pelo fluxo TLC (spec → tasks → execute) com commits atômicos citando o achado (`fix(C3): …`). | Pedido do usuário: planejamento e rastreabilidade. |
| 2026-09-11 | Branch `fase-0-correcoes-urgentes`; setup local commitado à parte (795584d). | Histórico limpo. |
| 2026-09-11 | "Investido" = Σ preço × quantidade só de itens "Comprado", em centavos. "Ganhei" (presente) não é gasto. Substitui a regra antiga do replit.md ("resolvidos contam como gastos"). | Auditoria C3; seed usa preço unitário (Fralda 8 un. × R$12). |
| 2026-09-11 | Catálogo de inspirações renovado por 90 dias (revisado 2026-09-11, vence 2026-12-10) + teste de alerta quando faltar < 14 dias. | Escolha do usuário (C4). |
| 2026-09-11 | Limite do reset de senha usa o limitador em memória existente (3/h por e-mail, 10/h por IP). Limitador persistente fica para a Fase 4. | Fecha o abuso já; persistência exige tabela/infra. |
| 2026-09-12 | Status do item vira controle visível de 3 opções; tocar no item abre a folha de edição. | Escolha do usuário (A3/A4). |
| 2026-09-12 | Passada a data prevista, a semana trava em 40 e o app pergunta se o bebê nasceu (sem campo novo no banco). | Escolha do usuário (M5); modo pós-parto vira feature própria. |
| 2026-09-12 | As 334 linhas comentadas do Workspace saíram já na Fase 1, antes da hora (A11 é da Fase 3). | A cópia dobrava o risco de editar o lugar errado. |
| 2026-09-16 | ~~Identidade do PRD §10: ivory/sage/vinho, Fraunces + Karla~~ — substituída em 2026-09-17. A fita métrica e os tokens em `src/styles/tokens.css` continuam. | Escolha do usuário. |
| 2026-09-16 | Cinco destinos (Início, Lista, Marcos, Orçamento, Perfil) numa casca única (`AppShell`, `NAV_ITEMS`); Inspirações é uma aba da Lista; "sair" só no Perfil. | Escolha do usuário (M4). |
| 2026-09-16 | Fase 3 com Vitest, Playwright + axe e ESLint como dependências de desenvolvimento; Playwright fixado em 1.60.0 (Chromium em cache). | Escolha do usuário. |
| 2026-09-16 | Inspirações sem foto: bloco com ícone da categoria. | Escolha do usuário (M7). |
| 2026-09-16 | CI só como arquivo, sem push. | Escolha do usuário. |
| 2026-09-17 | O seed do workspace acontece no cadastro; `GET /api/me/workspace` é só leitura (`ensureUserInitialized`). | M9. |
| 2026-09-16 | Sessões registradas (`auth_sessions`): "sair" encerra só o aparelho; "sair de todos" e a redefinição de senha revogam tudo. Tokens antigos (sem `sid`) deixam de valer no deploy. | Escolha do usuário (M10). |
| 2026-09-16 | Exclusão de conta imediata, com senha e a palavra EXCLUIR, numa transação sobre as 9 tabelas (sem FKs); exportação em JSON sem o token do link. | Escolha do usuário (LGPD). |
| 2026-09-16 | Limites de tentativa no Postgres (`auth_attempts`), chaves = escopo + HMAC; o global setup do E2E zera a tabela. Cabeçalhos por middleware próprio (sem helmet); CSP do front por `<meta>`, só no build. | Fase 4 (A9, M10). |
| 2026-09-16 | `main` protegida por ruleset: só PR, `checks` e `e2e` verdes com a branch em dia, sem force push nem exclusão, sem exceção para admin. | Pedido do usuário (M-3). |
| 2026-09-16 | O login não usa mais `login-pregnancy.png`: era a captura de um projeto de terceiros ("Pregnancy Tracker Logo", com a marca de outro produto). | Risco de direito de uso e de marca. |
| 2026-09-17 | Volta a identidade lilás de antes da Fase 2 (fundos lavanda, roxo, Montserrat — desde 2026-09-18 também nas etiquetas, sem Space Mono), com roxo de texto e degradê do botão mais escuros para passar no AA. | O dono preferia a paleta antiga. |
| 2026-09-17 | Login com foto de gestante sob véu roxo — desde 2026-09-18 a do Pexels (Jonathan Borba, Licença Pexels), trocada a pedido do dono; `login-pregnancy.png` apagado. A foto antiga é de banco pago (Shutterstock 1971086771 e outros, achada por busca reversa). | Escolha do dono entre foto gratuita e licenciar a original. |
| 2026-09-22 | Design novo "Ninho Bento" (ameixa, blocos pastel, Plus Jakarta Sans, logo do dono) aplicado como base global + Início primeiro; nomes de token mantidos; navegação por faixa 600/1024px; web app só no navegador, sem instalação. | Escolha do dono (base global em vez de "só o Início"); design system e canvas no Claude Design. |

| 2026-10-02 | Listas de presentes: o dinheiro não passa pelo Ninho (Pix estático direto para a mãe, confirmação manual "Recebi"); prometido conta para "quanto falta"; quem dá o item inteiro escolhe se o nome aparece; convidado sem conta, com link particular de gerenciamento. | Escolhas do dono; evita taxa, cadastro de empresa e estorno. |
| 2026-10-13 | Enxoval com várias listas (modelos: Mala da maternidade, Quarto do bebê, Enxoval do bebê, em branco), categorias que a mãe cria, renomeia e exclui (cada uma com linha no Orçamento) e itens do modelo marcados como "Sugestão" até ela mexer, com aviso que dá para fechar. | Escolhas do dono. |
| 2026-10-13 | O planejado do Orçamento mora na categoria (`checklist_categories.planned`); `budget_categories` fica vazia no schema. Dado antigo é migrado pela API ao subir, porque o deploy usa `drizzle-kit push`, que não roda script de dados. | Push só acrescenta; apagar a tabela é limpeza manual futura. |
| 2026-10-13 | O link público do Perfil e as inspirações usam a primeira lista; com mais de uma lista, o Orçamento agrupa por lista e o Início mostra "Por lista". | Assumido na spec `listas-e-categorias`; o dono pode mudar. |
| 2026-10-13 | Foto do produto nos presentes e nos itens do Enxoval, enviada do aparelho; buscar a foto na página da loja fica para a entrega seguinte. | Escolhas do dono. |
| 2026-10-13 | Fotos em WebP de até 1200px, sem metadados, num volume da VPS; endereço aleatório e público; foto de item apagado some numa limpeza de hora em hora (o que permite o Desfazer); 100 MB por conta. O sharp vai para a imagem da API por `pnpm deploy`. | Assumido na spec `foto-do-produto`; o dono pode mudar. |
| 2026-10-14 | Nome e telefone (WhatsApp) do convidado são obrigatórios no Enxoval e em Presentes; só a dona vê o telefone, com atalho para o WhatsApp; no Enxoval o convidado escolhe se o nome aparece; aviso curto de privacidade, sem caixa de aceite. Substitui "nada além do nome" (LP-R32). | Escolhas do dono, para saber quem escolheu o item. |
| 2026-10-14 | Telefone brasileiro com DDD, guardado em `+55…`; sem confirmação por código; a dona não edita o telefone. | Assumido na spec `contato-do-convidado`; o dono pode mudar. |
| 2026-12-16 | Kit "evolução familiar" entra fase a fase, cada uma em branch própria e atrás de flag. Jornada da família: tabelas `pregnancy_journeys` e `babies`, flag `NINHO_JORNADA`; o menu fica o atual até a Rotina existir; "encerrar o acompanhamento" no Perfil, neutro e reversível. | Escolhas do dono (2026-12-16). |
| 2026-12-16 | Nascimento: data entre 3 anos atrás e hoje, peso 300–7000 g, comprimento 20–65 cm; um bebê por gestação e uma gestação por conta; sem "desfazer nascimento". | Assumido na spec `jornada-familiar`; o dono pode mudar. |
| 2026-10-02 | Produção vai para uma VPS (Docker Compose, Postgres na própria máquina), não para o Replit; fotos das listas (E2) ficam num volume da VPS. | Escolha do dono. |

## Bloqueios

- Nenhum.

## Lições

- Testes de caracterização antes de refatorar pagaram na hora: acharam três bugs que a verificação manual tinha deixado passar (a automação do navegador digitava o texto de uma vez, escondendo o problema do campo de preço).
- `form.requestSubmit()` e `pressSequentially` são os jeitos confiáveis de simular envio por Enter e digitação real.
- Rodar o E2E numa `git worktree` com `pnpm install --offline` é rápido e permite validar um commit isolado.
- Limitadores e E2E: desde a Fase 4 os contadores ficam no banco, então o global setup faz `TRUNCATE auth_attempts`; contas de teste continuam com X-Forwarded-For próprio (aceito só via proxy local).
- `redact` do pino não protege erros do Drizzle: os valores da consulta vêm dentro da mensagem e do stack. Olhar a saída real do log antes de confiar na redação.
- Importar `@workspace/db` num teste unitário exige `DATABASE_URL`: regra pura vai em arquivo separado do acesso ao banco.
- Pergunta com duas opções parecidas ("voltar ao lilás" e "lilás com as fontes novas") deixou a escolha ambígua; nas opções, dizer exatamente o que muda e o que fica.
- Busca reversa (TinEye por URL pública) resolve rápido de onde vem uma imagem; o Google Lens pede CAPTCHA.
- Screenshot tirado por um spec temporário no ambiente de E2E é o jeito de conferir telas logadas sem criar dados no banco de dev.

- Animação de entrada que começa em `opacity: 0` deixa a tela em branco em abas em segundo plano e em capturas; animar só o deslocamento resolve.
- Grid com `1fr` cresce até o conteúdo mínimo (a fila de pílulas com rolagem própria gerou rolagem lateral na página): usar `minmax(0, 1fr)`.
- Script de contraste que sobe na árvore até achar fundo opaco foi suficiente para validar todas as telas; guardado em `scratchpad/audit.js` desta sessão — vale virar teste E2E com axe na Fase 3.

- Enter em formulário não é testável pelo teclado sintético do navegador automatizado: `form.requestSubmit()` confirma a ligação real.
- Devolver o foco guardando o elemento não basta: o React recria o botão de origem enquanto o diálogo está aberto. Guardar também o `data-testid` resolve.

- A classe `timeline-panel` foi parar no painel errado (C2) — mudanças de CSS por escopo de classe precisam de verificação visual na tela alvo.
- Medir no navegador (script que varre `getComputedStyle`) achou coisas que o CSS sozinho escondia: o piso de 12px exigiu 133 trocas, mas nenhuma tela quebrou porque a medição rodou em 320, 375 e 1024px.
- Sub-agentes em arquivos disjuntos (catálogo e API) rodaram em paralelo sem conflito; quem commita é sempre o orquestrador.

- Validar a migração numa cópia do banco de dev (`CREATE DATABASE … TEMPLATE ninho`, `push` sem `--force`, varredura por script) mostrou em minutos que o schema só acrescenta e que as contas antigas chegam inteiras — antes de escrever uma linha de tela.
- Captura tirada logo depois de um clique pode pegar o primeiro quadro da transição de cor (o ícone antigo ainda pintado): conferir pelo `aria-checked`/classe ou mover o mouse e capturar de novo antes de concluir que há bug.

- `pnpm deploy --legacy --prod` deixa o workspace marcado como instalação de produção: o próximo `pnpm run` tenta reinstalar e para por falta de terminal. `CI=true pnpm install --frozen-lockfile` devolve ao normal.
- O conjunto de produção no computador (`compose.local.yml`) não deixa cadastrar: `PUBLIC_APP_URL` em http é recusado em produção. Para testar com conta, um terceiro arquivo de compose pondo `PUBLIC_APP_URL: https://localhost:8088` na `api`, e a conta confirmada direto no banco local.
- Testar o que só existe em produção (binário nativo na imagem, volume com dono certo, limite de corpo do Nginx) com `docker run` da imagem e com o compose local pegou tudo antes do deploy, sem tocar na VPS.

## Todos

- [x] Atualizar `replit.md` com a nova regra de "investido" (feito na Fase 0).
- [ ] O catálogo de inspirações VENCEU em 2026-12-10: `recommendations.test.ts` e o E2E da aba Inspirações falham e as inspirações estão escondidas em produção. Renovar a curadoria.
- [ ] Conta de teste local `qa-ninho@teste.local` pode ser apagada do banco de dev quando não for mais útil.
- [x] Fases 0–4 na `main` (PR #1); actions em Node 24 (PR #2); CI obrigatório na `main` pelo ruleset `main protegida` (2026-09-16).
- [ ] Deploy da Fase 4: `db push` em produção (2 tabelas novas); todos precisarão entrar de novo; conferir `ALLOWED_ORIGINS` se houver outro domínio.
- [ ] Política de privacidade e termos de uso (texto jurídico) — decisão do dono. Ficou mais urgente em 2026-10-14: o Ninho passou a guardar o telefone de convidados.
- [ ] Ajustes pequenos vistos na divisão: plural "que já está" no modal de inspiração; iniciais do avatar do perfil diferentes das do topo; "gerar novo link" usa o mesmo handler de criar.
- [x] `public/login-pregnancy.png` apagado; login com foto licenciada (Pexels desde 2026-09-18).
- [ ] Modo escuro: os tokens estão prontos para uma paleta escura, que ficou fora da Fase 2.

## Ideias adiadas

- Foto do produto: usar a foto da página da loja (LP-R34, LP-R35), várias fotos por item, recorte, ampliar em tela cheia e mandar a cópia das fotos para fora da VPS.
- Listas do Enxoval: mover item entre listas, reordenar listas e categorias, escolher a cor da categoria, compartilhar outra lista que não a primeira, e um "apagar as sugestões que não mexi" no aviso.
- Apagar a tabela `budget_categories` (vazia em produção desde o deploy de `listas-e-categorias`, em 2026-10-13), à mão na VPS.
- Mover catálogo de inspirações para o banco/CMS (Fase 3+).

## Preferências

- Idioma: pt-BR em docs, commits e copy.
