# Ninho — Kit de evolução para Claude Code
16/12/2026 · Proposta v1.0

## Instalação
Extraia este ZIP na raiz do repositório Ninho, preservando as pastas existentes. Revise antes de copiar: nenhuma spec anterior deve ser sobrescrita. Leia `CLAUDE-PROMPT.md` e peça ao Claude que implemente uma fase por vez, em branch separada. Os PNG são mockups de referência, não telas atualmente em produção.

## Ordem de leitura
1. `PRODUCT-SPEC.md` — escopo, arquitetura, dados, segurança, critérios transversais.
2. `.specs/features/jornada-familiar/` — base de dados e navegação por etapa.
3. `.specs/features/pre-parto/` — contrações, sinais, plano e mala.
4. `.specs/features/rotina-bebe/` — registros de amamentação, sono, fraldas, crescimento.
5. `.specs/features/pos-parto/` — acompanhamento materno.
6. `.specs/features/365-descobertas/` — conteúdo educativo e diário.
7. `.specs/features/monetizacao/` — acesso pago, checkout e métricas.
8. `mockups/` — doze telas em PNG e HTML de referência.

Nenhuma alteração foi feita no GitHub. Não contém conteúdo clínico validado ou frontend de produção. As imagens simulam dados fictícios, não parâmetros médicos. O escopo P0/P1 deve ser validado antes de implementar.

## Limitações visuais
Os PNG foram desenhados como mockups estáticos, não capturas do aplicativo real. O arquivo HTML é uma referência alternativa de layout e não uma implementação funcional; os PNG utilizam Manrope como aproximação local da Plus Jakarta Sans, ausente neste ambiente. No código, reutilizar a fonte original e Lucide.
