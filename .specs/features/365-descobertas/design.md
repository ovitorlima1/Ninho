# 365 Descobertas — DESIGN

development_months(month_index,title,body,status,version), development_activities(id,slug,category,age_min,age_max,age_unit,materials,steps,safety,source_refs,status,reviewer,reviewed_at,version), content_versions, content_reviews, activity_logs, development_observations, observation_logs, journal_entries. Logs vinculados a baby_id e versão; status observado/ainda não observado/não registrado; moderar acesso a conteúdo promovido. /api/me/babies/:id/development/overview, /activities, /activities/:slug, /activity-logs, /observations, /journal. Admin com autorização específica. UI /descobertas, /descobertas/jornada, /descobertas/atividades, /descobertas/diario. Mockup 10-descobertas.png; 11-biblioteca.png; 12-diario.png. Referências e governança no PRODUCT-SPEC. Material editorial não é ficha clínica.

Preservar tokens, componentes e convenções do repositório. Validar contratos e migrations atuais antes de implementar.
