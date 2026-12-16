# Jornada familiar e nascimento — DESIGN

Tabelas propostas pregnancy_journeys(id, owner_user_id, due_date, status, created_at, archived_at), babies(id, journey_id, owner_user_id, display_name, birth_date, birth_time nullable, birth_weight_g nullable, birth_length_cm nullable, created_at, updated_at), caregiver_memberships(baby_id,user_id,role,status) P1. Migração backfill apenas quando dueDate existente, em transação, sem criar bebê fictício; não excluir profiles.dueDate. Valide relação owner/journey/baby. Índices owner/status, baby/owner. API /api/me/journeys, /api/me/journeys/:id/birth, /api/me/babies/:id, /api/me/babies/:id/caregivers (P1). Use requireAuth e transações. UI features/journey, workspace, AppShell, navPathFor e API client. Mockup 04-nascimento.png; home dinâmica 05-baby-inicio.png. Query keys por userId e babyId; limpar cache na troca/logout.

Preservar tokens, componentes e convenções do repositório. Validar contratos e migrations atuais antes de implementar.
