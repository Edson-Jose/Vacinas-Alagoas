
'use strict';

// Importa a conexao com PostgreSQL
const pool = require('../config/database');

// Converte os identificadores com seguranca
function mapVaccinationPoint(row) {
  const id = Number(row.id);
  const cityId = Number(row.cityId);

  if (
    !Number.isSafeInteger(id) ||
    !Number.isSafeInteger(cityId)
  ) {
    throw new RangeError(
      'Identificador fora do limite seguro.'
    );
  }

  return {
    ...row,
    id,
    cityId
  };
}

// Consulta os pontos de vacinacao por cidade
async function findByCityId(cityId) {
  const query = `
    SELECT
      vp.id,
      vp.city_id AS "cityId",
      vp.name,
      vp.address,
      vp.neighborhood,
      vp.phone,
      vp.opening_hours AS "openingHours",
      vp.source_url AS "sourceUrl",
      vp.verified_at::text AS "verifiedAt",

      COALESCE(
        (
          SELECT json_agg(v.name ORDER BY v.name)
          FROM vaccination_point_vaccines AS vpv
          INNER JOIN vaccines AS v
            ON v.id = vpv.vaccine_id
          WHERE vpv.vaccination_point_id = vp.id
        ),
        '[]'::json
      ) AS vaccines

    FROM vaccination_points AS vp
    WHERE vp.city_id = $1
    ORDER BY vp.name ASC, vp.id ASC
  `;

  const result = await pool.query(query, [cityId]);

  return result.rows.map(mapVaccinationPoint);
}

// Exporta as funcoes
module.exports = {
  findByCityId
};
