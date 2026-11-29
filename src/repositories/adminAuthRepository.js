'use strict';

const pool = require('../config/database');

async function findByUsername(username) {
  const result = await pool.query(
    `SELECT id, username, password_hash, is_active
       FROM public.admin_users
      WHERE LOWER(username) = LOWER($1)
      LIMIT 1`,
    [username]
  );

  return result.rows[0] || null;
}

async function createSession(adminId, tokenHash, expiresAt) {
  await pool.query(
    `INSERT INTO public.admin_sessions
       (admin_user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [adminId, tokenHash, expiresAt]
  );
}

async function findBySessionHash(tokenHash) {
  const result = await pool.query(
    `SELECT u.id, u.username
       FROM public.admin_sessions s
       JOIN public.admin_users u ON u.id = s.admin_user_id
      WHERE s.token_hash = $1
        AND s.expires_at > NOW()
        AND u.is_active = TRUE
      LIMIT 1`,
    [tokenHash]
  );

  return result.rows[0] || null;
}

async function deleteSession(tokenHash) {
  await pool.query(
    'DELETE FROM public.admin_sessions WHERE token_hash = $1',
    [tokenHash]
  );
}

async function recordLogin(adminId) {
  await pool.query(
    'UPDATE public.admin_users SET last_login_at = NOW() WHERE id = $1',
    [adminId]
  );
}

module.exports = {
  findByUsername,
  createSession,
  findBySessionHash,
  deleteSession,
  recordLogin
};
