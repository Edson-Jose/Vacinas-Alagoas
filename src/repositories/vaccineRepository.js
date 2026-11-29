'use strict';

const pool = require('../config/database');

function mapVaccine(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    description: row.description ?? null
  };
}

async function findAll() {
  const result = await pool.query(
    `SELECT id, name, description
       FROM public.vaccines
      ORDER BY name ASC, id ASC`
  );
  return result.rows.map(mapVaccine);
}

async function findById(id) {
  const result = await pool.query(
    `SELECT id, name, description
       FROM public.vaccines
      WHERE id = $1`,
    [id]
  );
  return mapVaccine(result.rows[0]);
}

async function create({ name, description }) {
  const result = await pool.query(
    `INSERT INTO public.vaccines (name, description)
     VALUES ($1, $2)
     RETURNING id, name, description`,
    [name, description]
  );
  return mapVaccine(result.rows[0]);
}

async function update(id, { name, description }) {
  const result = await pool.query(
    `UPDATE public.vaccines
        SET name = $2, description = $3
      WHERE id = $1
      RETURNING id, name, description`,
    [id, name, description]
  );
  return mapVaccine(result.rows[0]);
}

// Uma vacina vinculada a qualquer unidade nao pode ser excluida.
// A transacao e o FOR UPDATE protegem contra associacoes concorrentes.
async function deleteIfUnlinked(id) {
  const client = await pool.connect();
  let inTransaction = false;

  try {
    await client.query('BEGIN');
    inTransaction = true;

    const found = await client.query(
      'SELECT id FROM public.vaccines WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (found.rows.length === 0) {
      await client.query('ROLLBACK');
      inTransaction = false;
      return 'not_found';
    }

    const linked = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM public.vaccination_point_vaccines
         WHERE vaccine_id = $1
       ) AS linked`,
      [id]
    );

    if (linked.rows[0].linked) {
      await client.query('ROLLBACK');
      inTransaction = false;
      return 'linked';
    }

    await client.query('DELETE FROM public.vaccines WHERE id = $1', [id]);
    await client.query('COMMIT');
    inTransaction = false;
    return 'deleted';
  } catch (error) {
    if (inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Falha ao desfazer exclusao de vacina:', rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  deleteIfUnlinked
};
