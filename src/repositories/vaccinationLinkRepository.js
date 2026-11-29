'use strict';

const pool = require('../config/database');

const SELECT_LINK = `
 SELECT
   pvv.vaccination_point_id AS "pointId",
   pvv.vaccine_id AS "vaccineId",
   vp.name AS "pointName",
   c.name AS "cityName",
   v.name AS "vaccineName",
   pvv.source_url AS "sourceUrl",
   TO_CHAR(pvv.verified_at::date, 'YYYY-MM-DD') AS "verifiedAt"
 FROM public.vaccination_point_vaccines AS pvv
 JOIN public.vaccination_points AS vp ON vp.id = pvv.vaccination_point_id
 JOIN public.cities AS c ON c.id = vp.city_id
 JOIN public.vaccines AS v ON v.id = pvv.vaccine_id
`;

async function findAll() {
  const result = await pool.query(`${SELECT_LINK}
    ORDER BY c.name, vp.name, v.name`);
  return result.rows;
}

async function findByPair(pointId, vaccineId) {
  const result = await pool.query(`${SELECT_LINK}
    WHERE pvv.vaccination_point_id = $1 AND pvv.vaccine_id = $2`,
  [pointId, vaccineId]);
  return result.rows[0] || null;
}

async function pointExists(pointId) {
  const result = await pool.query('SELECT EXISTS(SELECT 1 FROM public.vaccination_points WHERE id = $1) AS found', [pointId]);
  return Boolean(result.rows[0]?.found);
}

async function vaccineExists(vaccineId) {
  const result = await pool.query('SELECT EXISTS(SELECT 1 FROM public.vaccines WHERE id = $1) AS found', [vaccineId]);
  return Boolean(result.rows[0]?.found);
}

async function create({ pointId, vaccineId, sourceUrl, verifiedAt }) {
  await pool.query(`
    INSERT INTO public.vaccination_point_vaccines
      (vaccination_point_id, vaccine_id, source_url, verified_at)
    VALUES ($1, $2, $3, $4::date)
  `, [pointId, vaccineId, sourceUrl, verifiedAt]);
  return findByPair(pointId, vaccineId);
}

async function update(pointId, vaccineId, { sourceUrl, verifiedAt }) {
  const result = await pool.query(`
    UPDATE public.vaccination_point_vaccines
       SET source_url = $3, verified_at = $4::date
     WHERE vaccination_point_id = $1 AND vaccine_id = $2
     RETURNING vaccination_point_id
  `, [pointId, vaccineId, sourceUrl, verifiedAt]);
  if (result.rowCount === 0) return null;
  return findByPair(pointId, vaccineId);
}

async function remove(pointId, vaccineId) {
  const result = await pool.query(`
    DELETE FROM public.vaccination_point_vaccines
     WHERE vaccination_point_id = $1 AND vaccine_id = $2
  `, [pointId, vaccineId]);
  return result.rowCount > 0;
}

module.exports = { findAll, findByPair, pointExists, vaccineExists, create, update, remove };
