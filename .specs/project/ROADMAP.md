# Roadmap

Derivado do plano de melhorias da auditoria "Raio-X do Ninho" (2026-09-11).
Códigos entre parênteses = achados da auditoria.

| Fase | Feature (`.specs/features/…`) | Achados | Status | Prazo |
|---|---|---|---|---|
| 0 | `fase-0-correcoes-urgentes` | C1, C2, C3, C4, C5, A2, A9 | **Concluída** (2026-09-11) | — |
| 1 | `fase-1-fluxos-do-dia-a-dia` | A3, A4, A6, A7, A8, M1, M2, M5, M13, M14, B1 | **Concluída** (2026-09-12) | — |
| 2 | `fase-2-design-system` | A1, A5, A10, M3, M4, M6, M8 (fontes), M11, M12 | **Concluída** (2026-09-16) | — |
| 3 | `fase-3-base-tecnica` | A11, A12, M7, M8, M9 | **Concluída** (2026-09-17) | — |
| 4 | `fase-4-seguranca-privacidade` | A9 (persistente), M10, B4 | **Concluída** (2026-09-16) | — |
| — | `lilas-e-foto-login` | — | **Concluída** (2026-09-18) | — |
| — | `design-novo-inicio` | diagnóstico d01–d04, d06 | **Concluída** (PR #5, na main em 2026-09-28) | — |
| — | `design-novo-telas` | diagnóstico d05, d07–d11; B3 | **Concluída** (PR #6, na main em 2026-09-29) | — |
| — | `busca-na-lista` | diagnóstico r08 | **Concluída** (PR #8, na main em 2026-09-29) | — |
| — | `verificacao-email` | diagnóstico l02; resíduo de B4 | **Concluída** (PR #9, na main em 2026-09-29) | — |
| — | `listas-de-presentes` (E1) | diagnóstico p01–p08, p10 | **E1 concluída** (PR #10, na main em 2026-10-02); E2 (fotos) e E3 (acompanhamento) especificadas | — |
| — | `listas-e-categorias` | pedido do dono (2026-10-13) | **Concluída** (PR #12, na main e no ar em 2026-10-13) | — |
| — | `foto-do-produto` | diagnóstico p09; pedido do dono (2026-10-13) | **Código pronto na branch** (2026-10-13); falta PR e deploy (volume e serviço novos na VPS) | — |
| — | `contato-do-convidado` | pedido do dono (2026-10-14) | **Concluída na branch** (2026-10-14); falta PR e deploy | — |
| — | `jornada-familiar` | kit evolução familiar, fase 1 (2026-12-16) | **Concluída na branch** (2026-12-16), atrás de `NINHO_JORNADA`; falta PR e deploy | — |
| — | `deploy-vps` | diagnóstico l04, l05, l09 | **Código pronto na branch** (2026-10-02); imagens ainda não construídas; falta o deploy na VPS | — |

## Marcos

- **M-0 — App legível e números certos** ✅ 2026-09-11 (fim da Fase 0): nenhuma fonte < 12px, zoom liberado,
  orçamento correto, inspirações válidas, reset de senha limitado.
- **M-1 — Lista utilizável por qualquer pessoa** ✅ 2026-09-12 (fim da Fase 1).
- **M-2 — Design system** ✅ 2026-09-16 (fim da Fase 2): zero cores fora de tokens, contraste AA medido em todas as telas. Lighthouse ainda não rodado (Fase 3, com CI).
- **M-4 — Dados protegidos e sob controle da usuária** ✅ 2026-09-16 (fim da Fase 4): sessões revogáveis,
  limites persistentes, cabeçalhos e CSP, exportação e exclusão de conta.
- **M-3 — CI obrigatório** ✅ 2026-09-16: CI verde no GitHub e exigido na `main` (ruleset `main protegida`).

## Acompanhamento

O que falta para o app ficar completo está na página "Diagnóstico do Ninho": https://claude.ai/artifact/UBfs6PnqqFvNb8PQbxTBSG
