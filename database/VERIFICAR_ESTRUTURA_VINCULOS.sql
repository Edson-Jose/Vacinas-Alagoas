-- EXECUTAR SOMENTE NO BANCO vaccination_alagoas, NO DBEAVER
-- Consulta de leitura: nao modifica nem apaga qualquer registro.
SELECT current_database() AS banco_atual;

SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'vaccination_point_vaccines'
ORDER BY ordinal_position;

SELECT
  (SELECT COUNT(*) FROM public.cities) AS municipios,
  (SELECT COUNT(*) FROM public.vaccination_points) AS unidades,
  (SELECT COUNT(*) FROM public.vaccines) AS vacinas_catalogadas,
  (SELECT COUNT(*) FROM public.vaccination_point_vaccines) AS vinculos_existentes;

-- Esperado para o pacote: vaccination_point_id, vaccine_id,
-- source_url, verified_at (tipos relacionados a IDs, texto e data).
-- Caso as colunas tenham nomes diferentes, nao instale o pacote.
