-- Sessões de administradores do Vacina Alagoas
-- Executar no banco vaccination_alagoas

CREATE TABLE IF NOT EXISTS public.admin_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    admin_user_id BIGINT NOT NULL
        REFERENCES public.admin_users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiration
    ON public.admin_sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user
    ON public.admin_sessions (admin_user_id);

SELECT current_database() AS banco,
       COUNT(*) AS sessoes_ativas_registradas
FROM public.admin_sessions
WHERE expires_at > NOW();
