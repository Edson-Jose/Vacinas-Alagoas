'use strict';

jest.mock('../src/repositories/adminAuthRepository', () => ({
  findByUsername: jest.fn(),
  createSession: jest.fn(),
  findBySessionHash: jest.fn(),
  deleteSession: jest.fn(),
  recordLogin: jest.fn()
}));

const crypto = require('node:crypto');
const request = require('supertest');
const app = require('../src/app');
const repository = require('../src/repositories/adminAuthRepository');

const validPassword = 'SenhaDeTeste!2026';
const salt = '1234567890abcdef1234567890abcdef';
const hash = crypto.scryptSync(validPassword, salt, 64, {
  N: 16384, r: 8, p: 1
}).toString('hex');

beforeEach(() => {
  jest.resetAllMocks();
  repository.findByUsername.mockResolvedValue({
    id: '1', username: 'gestor', is_active: true,
    password_hash: `scrypt$16384$8$1$${salt}$${hash}`
  });
  repository.findBySessionHash.mockResolvedValue({
    id: '1', username: 'gestor'
  });
});

test('GET /admin/auth/me sem cookie retorna 401', async () => {
  const response = await request(app).get('/admin/auth/me');
  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
});

test('POST /admin/auth/login com senha errada retorna 401', async () => {
  const response = await request(app).post('/admin/auth/login')
    .send({ username: 'gestor', password: 'senha-incorreta' });
  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
  expect(repository.createSession).not.toHaveBeenCalled();
});

test('POST /admin/auth/login cria cookie HttpOnly', async () => {
  const response = await request(app).post('/admin/auth/login')
    .send({ username: 'gestor', password: validPassword });
  expect(response.status).toBe(200);
  expect(response.body.data.user.username).toBe('gestor');
  expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly/);
  expect(response.headers['set-cookie'][0]).toMatch(/SameSite=Strict/);
  expect(repository.createSession).toHaveBeenCalledTimes(1);
});

test('GET /admin/auth/me com sessão valida retorna administrador', async () => {
  const login = await request(app).post('/admin/auth/login')
    .send({ username: 'gestor', password: validPassword });
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  const response = await request(app).get('/admin/auth/me')
    .set('Cookie', cookie);
  expect(response.status).toBe(200);
  expect(response.body.data.user.username).toBe('gestor');
});

test('POST /admin/auth/logout encerra sessão', async () => {
  const login = await request(app).post('/admin/auth/login')
    .send({ username: 'gestor', password: validPassword });
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  const response = await request(app).post('/admin/auth/logout')
    .set('Cookie', cookie);
  expect(response.status).toBe(200);
  expect(repository.deleteSession).toHaveBeenCalledTimes(1);
});

test('POST /admin/auth/login bloqueia origem externa', async () => {
  const response = await request(app).post('/admin/auth/login')
    .set('Origin', 'http://site-externo.invalid')
    .send({ username: 'gestor', password: validPassword });
  expect(response.status).toBe(403);
  expect(repository.findByUsername).not.toHaveBeenCalled();
});
