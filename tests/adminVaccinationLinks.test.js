'use strict';

jest.mock('../src/repositories/vaccinationLinkRepository', () => ({
  findAll: jest.fn(),
  findByPair: jest.fn(),
  pointExists: jest.fn(),
  vaccineExists: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn()
}));
jest.mock('../src/services/adminAuthService', () => ({ getAuthenticatedUser: jest.fn() }));

const request = require('supertest');
const AppError = require('../src/errors/AppError');
const app = require('../src/app');
const repository = require('../src/repositories/vaccinationLinkRepository');
const auth = require('../src/services/adminAuthService');

const cookie = 'va_admin=valid-test-session';
const payload = {
  pointId: 1,
  vaccineId: 2,
  sourceUrl: 'https://saude.exemplo.gov.br/informacao',
  verifiedAt: '2026-10-20'
};
const record = {
  ...payload,
  pointName: 'Unidade de teste', cityName: 'Cidade de teste', vaccineName: 'Vacina de teste'
};

function authed(req) { return req.set('Cookie', cookie); }
function write(req) { return authed(req).set('X-Vacina-Admin', '1'); }

beforeEach(() => {
  jest.resetAllMocks();
  auth.getAuthenticatedUser.mockImplementation(async req => {
    if (!String(req.headers.cookie || '').includes(cookie)) {
      throw new AppError('Autenticação necessária.', 401);
    }
    return { id: '1', username: 'gestor' };
  });
  repository.findAll.mockResolvedValue([record]);
  repository.findByPair.mockResolvedValue(null);
  repository.pointExists.mockResolvedValue(true);
  repository.vaccineExists.mockResolvedValue(true);
  repository.create.mockResolvedValue(record);
  repository.update.mockResolvedValue(record);
  repository.remove.mockResolvedValue(true);
});

test('GET de vinculos sem login retorna 401', async () => {
  const res = await request(app).get('/admin/vaccination-links');
  expect(res.status).toBe(401);
  expect(repository.findAll).not.toHaveBeenCalled();
});

test('GET autenticado lista vinculos', async () => {
  const res = await authed(request(app).get('/admin/vaccination-links'));
  expect(res.status).toBe(200);
  expect(res.body.data[0].vaccineName).toBe('Vacina de teste');
});

test('POST sem login retorna 401', async () => {
  const res = await request(app).post('/admin/vaccination-links')
    .set('X-Vacina-Admin', '1').send(payload);
  expect(res.status).toBe(401);
});

test('POST sem cabecalho administrativo retorna 403', async () => {
  const res = await authed(request(app).post('/admin/vaccination-links')).send(payload);
  expect(res.status).toBe(403);
});

test('POST com origem externa retorna 403', async () => {
  const res = await write(request(app).post('/admin/vaccination-links'))
    .set('Origin', 'https://outro-site.invalid').send(payload);
  expect(res.status).toBe(403);
});

test('POST cadastra vinculo comprovado', async () => {
  const res = await write(request(app).post('/admin/vaccination-links')).send(payload);
  expect(res.status).toBe(201);
  expect(repository.create).toHaveBeenCalledWith(payload);
});

test('POST com fonte http (sem HTTPS) retorna 400', async () => {
  const res = await write(request(app).post('/admin/vaccination-links'))
    .send({ ...payload, sourceUrl: 'http://site.test/informacao' });
  expect(res.status).toBe(400);
  expect(repository.create).not.toHaveBeenCalled();
});

test('POST com data invalida retorna 400', async () => {
  const res = await write(request(app).post('/admin/vaccination-links'))
    .send({ ...payload, verifiedAt: '2026-02-31' });
  expect(res.status).toBe(400);
  expect(repository.create).not.toHaveBeenCalled();
});

test('POST com unidade inexistente retorna 404', async () => {
  repository.pointExists.mockResolvedValue(false);
  const res = await write(request(app).post('/admin/vaccination-links')).send(payload);
  expect(res.status).toBe(404);
});

test('POST com vinculo duplicado retorna 409', async () => {
  repository.findByPair.mockResolvedValue(record);
  const res = await write(request(app).post('/admin/vaccination-links')).send(payload);
  expect(res.status).toBe(409);
});

test('POST com violacao de unicidade no PostgreSQL retorna 409', async () => {
  repository.create.mockRejectedValue({ code: '23505' });
  const res = await write(request(app).post('/admin/vaccination-links')).send(payload);
  expect(res.status).toBe(409);
});

test('PUT corrige fonte e data sem alterar unidade ou vacina', async () => {
  const res = await write(request(app).put('/admin/vaccination-links/1/2'))
    .send({ sourceUrl: payload.sourceUrl, verifiedAt: payload.verifiedAt });
  expect(res.status).toBe(200);
  expect(repository.update).toHaveBeenCalledWith(1, 2, {
    sourceUrl: payload.sourceUrl, verifiedAt: payload.verifiedAt
  });
});

test('PUT de vinculo inexistente retorna 404', async () => {
  repository.update.mockResolvedValue(null);
  const res = await write(request(app).put('/admin/vaccination-links/1/2'))
    .send({ sourceUrl: payload.sourceUrl, verifiedAt: payload.verifiedAt });
  expect(res.status).toBe(404);
});

test('DELETE remove apenas vinculo', async () => {
  const res = await write(request(app).delete('/admin/vaccination-links/1/2'));
  expect(res.status).toBe(200);
  expect(repository.remove).toHaveBeenCalledWith(1, 2);
});

test('DELETE com id invalido retorna 400', async () => {
  const res = await write(request(app).delete('/admin/vaccination-links/abc/2'));
  expect(res.status).toBe(400);
  expect(repository.remove).not.toHaveBeenCalled();
});

test('DELETE de vinculo inexistente retorna 404', async () => {
  repository.remove.mockResolvedValue(false);
  const res = await write(request(app).delete('/admin/vaccination-links/1/2'));
  expect(res.status).toBe(404);
});
