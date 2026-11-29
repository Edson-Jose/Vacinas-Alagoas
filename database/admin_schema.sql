
-- Vacina Alagoas
-- Estrutura para contas administrativas

CREATE TABLE IF NOT EXISTS public.admin_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    username VARCHAR(50) NOT NULL,

    password_hash TEXT NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    last_login_at TIMESTAMPTZ,

    CONSTRAINT chk_admin_username_format
        CHECK (username ~ '^[A-Za-z0-9._-]{3,50}$')
);

-- Impede nomes duplicados, mesmo com letras
-- maiusculas ou minusculas diferentes
CREATE UNIQUE INDEX IF NOT EXISTS ux_admin_users_username_ci
    ON public.admin_users (LOWER(username));

COMMENT ON TABLE public.admin_users IS
    'Administradores autorizados a gerenciar vacinas no Vacina Alagoas.';

COMMENT ON COLUMN public.admin_users.password_hash IS
    'Hash de senha com salt; nunca armazenar a senha original.';

-- Verifica a quantidade de administradores
SELECT
    current_database() AS banco_atual,
    COUNT(*) AS administradores_cadastrados
FROM public.admin_users;

