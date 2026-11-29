-- Vacina Alagoas: evita cadastrar nomes duplicados com letras maiusculas/minusculas diferentes.
-- Execute apenas depois de conferir que esta conectado a vaccination_alagoas.
-- Se existirem nomes duplicados, este comando nao os exclui: ele exibira um erro.
CREATE UNIQUE INDEX IF NOT EXISTS ux_vaccines_name_ci
    ON public.vaccines (LOWER(name));

SELECT current_database() AS banco,
       COUNT(*) AS vacinas_cadastradas
FROM public.vaccines;
