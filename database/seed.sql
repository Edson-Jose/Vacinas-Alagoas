
-- PROJETO INTEGRADOR IV-B
-- Dados iniciais de municipios de Alagoas
-- Fonte: IBGE
-- Data de verificacao: 20/11/2026

BEGIN;

INSERT INTO cities (
    name,
    state,
    ibge_code,
    source_url,
    verified_at
)
VALUES
(
    'Macei' || CHR(243),
    'Alagoas',
    '2704302',
    'https://www.ibge.gov.br/cidades-e-estados/al/maceio.html',
    DATE '2026-11-20'
),
(
    'Arapiraca',
    'Alagoas',
    '2700300',
    'https://www.ibge.gov.br/cidades-e-estados/al/arapiraca.html',
    DATE '2026-11-20'
),
(
    'Porto Calvo',
    'Alagoas',
    '2707305',
    'https://www.ibge.gov.br/cidades-e-estados/al/porto-calvo.html',
    DATE '2026-11-20'
)
ON CONFLICT (ibge_code) DO NOTHING;

COMMIT;
