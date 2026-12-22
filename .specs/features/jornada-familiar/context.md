# Jornada familiar — contexto

**Reunido em:** 2026-12-16
**Spec:** `.specs/features/jornada-familiar/spec.md`
**Estado:** pronto para o design

## Limite da feature

Gestação e bebê no banco, registro e correção do nascimento, idade do bebê no Início e encerramento neutro da
gestação. Tudo atrás de `NINHO_JORNADA`. Menu, listas, presentes, orçamento e marcos continuam como estão.

## Decisões

### Menu depois do nascimento

- O menu continua Início, Lista, Marcos, Orçamento e Perfil. O menu por etapa entra com a Rotina do bebê.

### Encerrar o acompanhamento

- Entra nesta fase, no Perfil, como link discreto, com confirmação de texto neutro, sem pedir motivo, e com "Retomar".

### A critério do agente

- Faixas de validação, texto da idade, criação lazy da jornada e sincronia da data prevista: ver "Assumptions" na spec.

## Referências

- Mockups `04-nascimento.png` e `05-baby-inicio.png` em `.specs/project/evolucao-familiar/mockups/`. São referência
  visual; a tela usa os componentes e tokens do app.

## Ideias adiadas

- Menu por etapa (Parto; Rotina, Descobertas, Mamãe).
- Cuidadores convidados, segunda gestação e gêmeos.
