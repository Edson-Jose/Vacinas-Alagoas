'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const AppError = require('../errors/AppError');
const repository = require('../repositories/adminAuthRepository');

const scryptAsync = promisify(crypto.scrypt);
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const COOKIE_NAME = 'va_admin';

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function readSessionToken(req) {
  const cookies = (req.headers.cookie || '').split(';');
  const prefix = `${COOKIE_NAME}=`;
  const item = cookies.map((value) => value.trim())
    .find((value) => value.startsWith(prefix));
  const token = item ? item.slice(prefix.length) : null;

  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

async function verifyPassword(password, storedHash) {
  const parts = String(storedHash).split('$');

  if (
    parts.length !== 6 ||
    parts[0] !== 'scrypt' ||
    parts[1] !== '16384' ||
    parts[2] !== '8' ||
    parts[3] !== '1' ||
    !/^[a-f0-9]{32}$/i.test(parts[4]) ||
    !/^[a-f0-9]{128}$/i.test(parts[5])
  ) {
    throw new Error('Formato do hash administrativo inválido.');
  }

  const expected = Buffer.from(parts[5], 'hex');
  const actual = await scryptAsync(password, parts[4], 64, {
    N: 16384, r: 8, p: 1
  });

  return crypto.timingSafeEqual(actual, expected);
}

async function login(username, password) {
  if (
    typeof username !== 'string' ||
    !/^[A-Za-z0-9._-]{3,50}$/.test(username.trim()) ||
    typeof password !== 'string' ||
    password.length === 0 || password.length > 128
  ) {
    throw new AppError('Informe usuário e senha válidos.', 400);
  }

  const user = await repository.findByUsername(username.trim());

  if (!user || !user.is_active) {
    throw new AppError('Usuário ou senha inválidos.', 401);
  }

  const matches = await verifyPassword(password, user.password_hash);
  if (!matches) {
    throw new AppError('Usuário ou senha inválidos.', 401);
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await repository.createSession(user.id, tokenHash(token), expiresAt);
  await repository.recordLogin(user.id);

  return {
    token,
    user: { id: String(user.id), username: user.username }
  };
}

async function getAuthenticatedUser(req) {
  const token = readSessionToken(req);
  if (!token) {
    throw new AppError('Autenticação necessária.', 401);
  }

  const user = await repository.findBySessionHash(tokenHash(token));
  if (!user) {
    throw new AppError('Sessão inválida ou expirada.', 401);
  }

  return { id: String(user.id), username: user.username };
}

async function logout(req) {
  const token = readSessionToken(req);
  if (token) {
    await repository.deleteSession(tokenHash(token));
  }
}

module.exports = {
  COOKIE_NAME,
  SESSION_DURATION_MS,
  login,
  getAuthenticatedUser,
  logout
};
