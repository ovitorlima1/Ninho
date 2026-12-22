# Pós-parto materno — DESIGN

maternal_logs(id, owner_user_id, journey_id, type, recorded_at, value JSONB validado, notes), support_tasks(id,owner_user_id,journey_id,title,status,due_date,assignee_label). /api/me/journeys/:id/maternal-logs, /support-tasks. Separar permissões: proprietário da gestação, não membro por vínculo do bebê; não enviar texto livre à telemetria. UI /mamae, /mamae/diario, /mamae/apoio. Mockup 09-pos-parto.png. Revisão profissional antes de publicar material de saúde.

Preservar tokens, componentes e convenções do repositório. Validar contratos e migrations atuais antes de implementar.
