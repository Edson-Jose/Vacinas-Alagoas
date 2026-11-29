
'use strict';

// Importa a conexao com o PostgreSQL
const pool = require('../config/database');

// Converte o identificador BIGINT para numero
function mapCity(row) {
  const id = Number(row.id);

  if (!Number.isSafeInteger(id)) {
    throw new RangeError(
      'Identificador de cidade fora do limite seguro.'
    );
  }

  return {
    ...row,
    id
  };
}

// Consulta todas as cidades cadastradas
async function findAll() {
  const query = `
    SELECT
      id,
      name,
      state,
      ibge_code AS "ibgeCode",
      source_url AS "sourceUrl",
      verified_at::text AS "verifiedAt"
    FROM cities
    ORDER BY name ASC, id ASC
  `;

  const result = await pool.query(query);

  return result.rows.map(mapCity);
}

// Consulta uma cidade pelo identificador
async function findById(id) {
  const query = `
    SELECT
      id,
      name,
      state,
      ibge_code AS "ibgeCode",
      source_url AS "sourceUrl",
      verified_at::text AS "verifiedAt"
    FROM cities
    WHERE id = $1
  `;

  const result = await pool.query(query, [id]);

  if (result.rows.length === 0) {
    return null;
  }

  return mapCity(result.rows[0]);
}

// Exporta as funcoes
module.exports = {
  findAll,
  findById
};
