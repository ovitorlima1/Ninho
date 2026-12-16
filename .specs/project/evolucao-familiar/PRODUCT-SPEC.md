# Ninho — Gestação, parto e primeiro ano
Versão 1.0 · Proposta de produto / SDD

## Objetivo
Evoluir app de enxoval para acompanhamento familiar contínuo: gestação → preparação para parto → registro do nascimento → pós-parto e primeiros 12 meses. Manter todas as ferramentas atuais; usuário escolhe etapa e pode consultar gestação anterior. O Ninho é organização e educação, não monitor médico, pronto atendimento, triagem ou diagnóstico.

## Código verificado (main, 16/12/2026)
Repositório ovitorlima1/Ninho. Monorepo pnpm: SPA React 19 + Vite + Wouter + TanStack React Query em artifacts/ninho; API Express 5 em artifacts/api-server; PostgreSQL/Drizzle em lib/db; contrato atual manual em src/lib/api.ts e infraestrutura OpenAPI/Orval em lib/api-spec. Sessão cookie HttpOnly e requireAuth. AppShell e workspace-page escolhem painéis. Navegação atual Início, Lista, Marcos, Orçamento, Perfil. profiles contém dueDate, babyName, hospital, supportPerson; milestones são gestacionais. Não há base de bebê/família verificada. Não duplicar autenticação nem reaproveitar milestones gestacionais para dados clínicos infantis. A documentação mais antiga contém referências a App.tsx monolítico/paleta lilás; seguir código atual: features modularizadas, tokens Bento e Plus Jakarta Sans.

## Prioridades
P0 jornada e perfis; pré-parto; registro nascimento; mamadas/fraldas/sono; isolamento dos registros e dados essenciais gratuitos. P1 pós-parto, compartilhamento de cuidadores, 365 Descobertas com revisão, relatórios descritivos. P2 pagamentos, fotos privadas, áudio/IA após avaliação de privacidade. Pagamentos antecipáveis após conteúdo revisado sem bloquear dados essenciais. Hipótese preço R$ 29,90 pagamento único de Descobertas; R$ 39,90 pacote Baby; validar comercialmente, sem recorrência implícita.

## Navegação e transições
Reaproveitar AppShell, cinco destinos por etapa, deep links e cabeçalho. Gestação: Início, Lista, Marcos, Parto, Perfil; orçamento continua disponível em Lista e link /budget preservado. Pós-nascimento: Início, Rotina, Descobertas, Mamãe, Perfil; enxoval, presentes, orçamento e marcos acessíveis via Histórico/Organização no perfil. Conservar rotas antigas e fallback explícito 404 no domínio novo. Barra móvel abaixo de 600px, rail em tablet, sidebar a partir de 1024px. Nenhum fluxo clínico acionado automaticamente por idade prevista.

## Modelo de domínio (detalhes nas designs)
Entidades gestação, bebê, membros/família (MVP proprietário; convites posteriores), pré-parto, rotina, observações, diário, conteúdo editorial, compras. Separar data civil (nascimento) e timestamps UTC (eventos). IDs opacos, FKs, índices por proprietário/bebê/data, constraints; preservar dados pré-existentes sem inventar nascimento ou gestação. Autorização a cada objeto, escopo de proprietário no SQL e serviços; avaliar RLS adicional, não supor Supabase. Migrations versionadas e teste em base com dados antigos.

## UI tokens do código
Fonte Plus Jakarta Sans. --color-bg #f8f3f6; surface #fff; ink #2a1c26; muted #6c5c67; brand #82376f; brand-strong #6a2a5b; brand-soft #efd6e8; pastéis peach #ffdccb, mint #cfebdd, butter #fff0bf. Usar pares on-tile existentes; navegação escura #2a1c26 ativa malva. Raio 10/16/22/28px; espaçamento 4/8/12/16/20/24/32/40; toque ≥44px. Sem cores literais nas novas folhas, sem gradientes decorativos, sem badges sem utilidade. Mockups são referência visual: usar componentes reais e tokens, não rasterizar UI. WCAG AA, foco, navegação por teclado, leitor de tela e reduced motion. Layouts empty/error/loading, feedback de salvamento, mobile sem overflow.

## Segurança clínica e de dados
Registro manual ≠ diagnóstico. Não estimar dilatação, fase do parto, horário de nascimento, risco, normalidade ou atraso. Não usar cronômetro/contador para recomendar aguardar avaliação ou substituir instruções da equipe. Informação de segurança gratuita, visível e independente de analytics, checkout ou login em contexto necessário. Suspeita de perda de líquido, sangramento ou redução dos movimentos fetais: recomendar avaliação profissional sem esperar confirmação do app (referência Ministério da Saúde). Regras de orientação e conteúdos revisados por obstetra/pediatra e versionados antes de publicar. Sem doses, metas de sono/alimentação, escores de desenvolvimento ou prescrição automatizada. Em prematuridade só usar idade corrigida com regra validada; caso contrário sem sugestão automática. Links de presentes públicos nunca recebem dados maternos/infantis. Não reutilizar mídia pública para fotos privadas. Redigir logs e limitar telemetria; dados de saúde e crianças exigem análise jurídica de base legal, melhor interesse, retenção, consentimentos quando aplicáveis, exportação/exclusão, segurança e controle entre cuidadores. Backups e restore testados. CSRF, rate limit e proteção de sessão seguindo código vigente. Nenhuma IA no MVP.

## Fontes de referência
- Ministério da Saúde, Caderneta Brasileira da Gestante: https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-mulher/publicacoes/caderneta-brasileira-da-gestante.pdf
- Ministério da Saúde, Caderneta da Criança: https://bvsms.saude.gov.br/bvs/publicacoes/caderneta_crianca_menino_passaporte_cidadania_7edrev.pdf
- CDC, Developmental Milestones: https://www.cdc.gov/act-early/milestones/
- ANPD, Enunciado 1/2023: https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes
Referências consultadas previamente nesta conversa, não validação clínica. Produzir conteúdo original com fontes e revisor qualificado.

## Critérios transversais de aceite
- Conta antiga mantém checklist, presentes, orçamento, navegação e perfil; nenhuma data de nascimento inferida.
- Requisições forjando IDs de outra conta retornam 403/404 sem vazamento; teste de todos CRUDs, exportação e mídia.
- Ações repetidas/retry não duplicam eventos; timezones, fim de mês, mudança de dia, timer, estados offline/online e sincronização testados.
- Nenhum registro sensível em logs/analytics/rotas públicas; exclusão e acesso revogado funcionam.
- Telas em 375/390/768/1280px sem overflow, foco visível e ações acessíveis.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e` executados e resultados documentados. Não declarar teste aprovado se não executado.
