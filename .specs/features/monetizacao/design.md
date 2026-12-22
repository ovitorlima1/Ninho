# Monetização low ticket — DESIGN

product_entitlements(owner_user_id,product_key,status,purchase_id,granted_at,revoked_at), purchase_events(provider,event_id unique,purchase_id,type,state,received_at). Não armazenar cartão; provedor ainda a definir. API /api/me/products, /checkout, /entitlements e /api/webhooks/payments (assinatura validada sobre raw body conforme provedor). Não incluir conteúdo pago em bundles públicos. Ações administrativas auditadas. Eventos analytics genéricos e consentimentos/privacidade conforme política. UI /descobertas/acesso, status da compra, suporte e reembolso. Feature flag e sandbox obrigatório.

Preservar tokens, componentes e convenções do repositório. Validar contratos e migrations atuais antes de implementar.
