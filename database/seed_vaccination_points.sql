-- Vacina Alagoas - cadastramento inicial de unidades identificadas em fontes publicas.
-- Fontes conferidas em 25/11/2026. Isto NAO valida estoque de vacinas em tempo real.
-- Execute somente na base vaccination_alagoas.
-- IMPORTANTE: o campo opening_hours fica NULL onde se conhece somente o
-- horario geral da UBS, mas nao o horario da sala de vacinacao.
-- Nao adicionamos vacinas ao relacionamento vaccination_point_vaccines:
-- a oferta e a disponibilidade precisam de verificacao especifica.

BEGIN;

WITH dados (
    ibge_code,
    name,
    address,
    neighborhood,
    phone,
    opening_hours,
    source_url,
    verified_at
) AS (
    VALUES
    (
      '2704302',
      'Ponto de vacinação - Maceió Shopping',
      'Av. Comendador Gustavo Paiva, 2990, Mangabeiras, Maceió - AL',
      'Mangabeiras',
      NULL,
      'Segunda a domingo, das 12h às 20h (sujeito a alterações)',
      'https://maceio.al.gov.br/noticias/sms/vacinacao-contra-a-covid-19-e-ampliada-para-todas-as-unidades-de-saude-de-maceio',
      DATE '2026-11-25'
    ),
    (
      '2704302',
      'Ponto de vacinação - Shopping Pátio Maceió',
      'Av. Menino Marcelo, 3800, Cidade Universitária, Maceió - AL',
      'Cidade Universitária',
      NULL,
      'Segunda a domingo, das 12h às 20h (sujeito a alterações)',
      'https://maceio.al.gov.br/noticias/sms/vacinacao-contra-a-covid-19-e-ampliada-para-todas-as-unidades-de-saude-de-maceio',
      DATE '2026-11-25'
    ),
    (
      '2704302',
      'Sala de vacinação - PAM Salgadinho',
      'Av. do Ferroviário, 241, Centro, Maceió - AL',
      'Centro',
      NULL,
      'Segunda a sexta-feira, das 9h às 17h (sujeito a alterações)',
      'https://maceio.al.gov.br/noticias/sms/pam-salgadinho-possui-ponto-fixo-de-vacinacao-em-funcionamento',
      DATE '2026-11-25'
    ),
    (
      '2700300',
      '1º Centro de Saúde',
      'Rua Odilon Araújo Amorim, 27, São Luiz, Arapiraca - AL',
      'São Luiz',
      NULL,
      NULL,
      'https://web.arapiraca.al.gov.br/2026/04/arapiraca-realiza-dia-d-da-vacinacao-contra-influenza-2026-neste-sabado-11/',
      DATE '2026-11-25'
    ),
    (
      '2700300',
      '2º Centro de Saúde',
      'Rua Expedicionários Brasileiros, 124, Baixa Grande, Arapiraca - AL',
      'Baixa Grande',
      NULL,
      NULL,
      'https://web.arapiraca.al.gov.br/2026/04/arapiraca-realiza-dia-d-da-vacinacao-contra-influenza-2026-neste-sabado-11/',
      DATE '2026-11-25'
    ),
    (
      '2707305',
      'UBS Varadouro I',
      'Rua dos Bancários, s/n, Centro, Porto Calvo - AL',
      'Centro',
      NULL,
      NULL,
      'https://portocalvo.al.gov.br/home/orgaos-municipais/secretaria-de-saude/',
      DATE '2026-11-25'
    ),
    (
      '2707305',
      'UBS Antártica',
      'Loteamento Maria Cícera, s/n, Centro, Porto Calvo - AL',
      'Centro',
      NULL,
      NULL,
      'https://portocalvo.al.gov.br/home/orgaos-municipais/secretaria-de-saude/',
      DATE '2026-11-25'
    )
)
INSERT INTO vaccination_points (
    city_id, name, address, neighborhood,
    phone, opening_hours, source_url, verified_at
)
SELECT
    c.id, d.name, d.address, d.neighborhood,
    d.phone, d.opening_hours, d.source_url, d.verified_at
FROM dados AS d
JOIN cities AS c ON c.ibge_code = d.ibge_code
WHERE NOT EXISTS (
    SELECT 1
    FROM vaccination_points AS existing
    WHERE existing.city_id = c.id
      AND existing.name = d.name
);

COMMIT;

-- Confira quantos pontos cada municipio tem agora.
SELECT c.name AS cidade, COUNT(vp.id) AS pontos
FROM cities AS c
LEFT JOIN vaccination_points AS vp ON vp.city_id = c.id
GROUP BY c.id, c.name
ORDER BY c.name;

-- Confira as unidades e sua fonte.
SELECT c.name AS cidade, vp.id, vp.name AS unidade,
       vp.address, vp.opening_hours, vp.verified_at
FROM vaccination_points AS vp
JOIN cities AS c ON c.id = vp.city_id
ORDER BY c.name, vp.name;
