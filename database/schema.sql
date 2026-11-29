
-- PROJETO INTEGRADOR IV-B
-- Sistema de Consulta de Pontos de Vacinacao
-- Banco: vaccination_alagoas

BEGIN;

-- 1. Tabela de municipios
CREATE TABLE IF NOT EXISTS cities (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(120) NOT NULL
        CHECK (LENGTH(TRIM(name)) > 0),

    state VARCHAR(50) NOT NULL DEFAULT 'Alagoas'
        CHECK (state = 'Alagoas'),

    ibge_code VARCHAR(7) NOT NULL UNIQUE
        CHECK (ibge_code ~ '^27[0-9]{5}$'),

    source_url TEXT NOT NULL
        CHECK (source_url LIKE 'https://%'),

    verified_at DATE NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_cities_name_state
        UNIQUE (name, state)
);

-- 2. Tabela de pontos de vacinacao
CREATE TABLE IF NOT EXISTS vaccination_points (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    city_id BIGINT NOT NULL,

    name VARCHAR(200) NOT NULL
        CHECK (LENGTH(TRIM(name)) > 0),

    address TEXT,
    neighborhood VARCHAR(150),
    phone VARCHAR(30),
    opening_hours TEXT,

    source_url TEXT NOT NULL
        CHECK (source_url LIKE 'https://%'),

    verified_at DATE NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_vaccination_points_city
        FOREIGN KEY (city_id)
        REFERENCES cities(id)
        ON DELETE RESTRICT
);

-- 3. Tabela de vacinas
CREATE TABLE IF NOT EXISTS vaccines (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(150) NOT NULL UNIQUE
        CHECK (LENGTH(TRIM(name)) > 0),

    description TEXT
);

-- 4. Relacionamento entre pontos e vacinas
CREATE TABLE IF NOT EXISTS vaccination_point_vaccines (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    vaccination_point_id BIGINT NOT NULL,
    vaccine_id BIGINT NOT NULL,

    source_url TEXT NOT NULL
        CHECK (source_url LIKE 'https://%'),

    verified_at DATE NOT NULL,

    CONSTRAINT fk_point_vaccine_point
        FOREIGN KEY (vaccination_point_id)
        REFERENCES vaccination_points(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_point_vaccine_vaccine
        FOREIGN KEY (vaccine_id)
        REFERENCES vaccines(id)
        ON DELETE CASCADE,

    CONSTRAINT uq_point_vaccine
        UNIQUE (vaccination_point_id, vaccine_id)
);

-- 5. Indices para melhorar consultas
CREATE INDEX IF NOT EXISTS idx_vaccination_points_city
    ON vaccination_points(city_id);

CREATE INDEX IF NOT EXISTS idx_point_vaccines_vaccine
    ON vaccination_point_vaccines(vaccine_id);

COMMIT;
