'use strict';

jest.mock('../src/repositories/vaccineRepository', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  deleteIfUnlinked: jest.fn()
}));

jest.mock('../src/services/adminAuthService', () => ({
  getAuthenticatedUser: jest.fn()
}));

const request = require('supertest');
const AppError = require('../src/errors/AppError');
const app = require('../src/app');
const repo = require('../src/repositories/vaccineRepository');
const authService = require('../src/services/adminAuthService');

const session = 'va_admin=valid-test-session';
const adminHeader = { 'X-Vacina-Admin': '1' };
const vaccine = { id: 1, name: 'Vacina de Teste', description: 'Registro ficticio de teste' };

beforeEach(() => {
  jest.resetAllMocks();
  authService.getAuthenticatedUser.mockImplementation(async (req) => {
    if (!String(req.headers.cookie || '').includes(session)) {
      throw new AppError('Autenticação necessária.', 401);
    }
    return { id: '1', username: 'gestor' };
  });
  repo.findAll.mockResolvedValue([vaccine]);
  repo.findById.mockResolvedValue(vaccine);
  repo.create.mockResolvedValue(vaccine);
  repo.update.mockResolvedValue(vaccine);
  repo.deleteIfUnlinked.mockResolvedValue('deleted');
});

test('GET /admin/vaccines sem sessao retorna 401', async () => {
  const res = await request(app).get('/admin/vaccines');
  expect(res.status).toBe(401);
  expect(repo.findAll).not.toHaveBeenCalled();
});

test('POST /admin/vaccines sem sessao retorna 401', async () => {
  const res = await request(app).post('/admin/vaccines')
    .set(adminHeader).send({ name: 'Teste' });
  expect(res.status).toBe(401);
  expect(repo.create).not.toHaveBeenCalled();
});

test('GET /admin/vaccines lista vacinas autenticado', async () => {
  const res = await request(app).get('/admin/vaccines').set('Cookie', session);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ success: true, data: [vaccine] });
});

test('GET /admin/vaccines/:id retorna vacina', async () => {
  const res = await request(app).get('/admin/vaccines/1').set('Cookie', session);
  expect(res.status).toBe(200);
  expect(res.body.data.name).toBe('Vacina de Teste');
  expect(repo.findById).toHaveBeenCalledWith(1);
});

test('GET /admin/vaccines/:id inexistente retorna 404', async () => {
  repo.findById.mockResolvedValue(null);
  const res = await request(app).get('/admin/vaccines/99').set('Cookie', session);
  expect(res.status).toBe(404);
});

test.each(['0', 'abc', '9007199254740992'])(
  'GET /admin/vaccines/%s retorna 400', async (id) => {
    const res = await request(app).get(`/admin/vaccines/${id}`)
      .set('Cookie', session);
    expect(res.status).toBe(400);
    expect(repo.findById).not.toHaveBeenCalled();
  }
);

test('POST /admin/vaccines cadastra vacina e retorna 201', async () => {
  const res = await request(app).post('/admin/vaccines')
    .set('Cookie', session).set(adminHeader)
    .send({ name: 'Vacina de Teste', description: 'Registro ficticio de teste' });
  expect(res.status).toBe(201);
  expect(res.body.data).toEqual(vaccine);
  expect(repo.create).toHaveBeenCalledWith({
    name: 'Vacina de Teste', description: 'Registro ficticio de teste'
  });
});

test('POST /admin/vaccines nome invalido retorna 400', async () => {
  const res = await request(app).post('/admin/vaccines')
    .set('Cookie', session).set(adminHeader)
    .send({ name: ' ', description: 'Teste' });
  expect(res.status).toBe(400);
  expect(repo.create).not.toHaveBeenCalled();
});

test('POST sem cabecalho administrativo retorna 403', async () => {
  const res = await request(app).post('/admin/vaccines')
    .set('Cookie', session).send({ name: 'Teste' });
  expect(res.status).toBe(403);
  expect(repo.create).not.toHaveBeenCalled();
});

test('POST com origem externa retorna 403', async () => {
  const res = await request(app).post('/admin/vaccines')
    .set('Cookie', session).set(adminHeader)
    .set('Origin', 'https://outro-site.invalid')
    .send({ name: 'Teste' });
  expect(res.status).toBe(403);
  expect(repo.create).not.toHaveBeenCalled();
});

test('POST com nome duplicado retorna 409', async () => {
  repo.create.mockRejectedValue({ code: '23505' });
  const res = await request(app).post('/admin/vaccines')
    .set('Cookie', session).set(adminHeader).send({ name: 'Teste' });
  expect(res.status).toBe(409);
});

test('PUT /admin/vaccines/:id atualiza vacina', async () => {
  const res = await request(app).put('/admin/vaccines/1')
    .set('Cookie', session).set(adminHeader)
    .send({ name: 'Vacina de Teste', description: null });
  expect(res.status).toBe(200);
  expect(repo.update).toHaveBeenCalledWith(1, {
    name: 'Vacina de Teste', description: null
  });
});

test('DELETE /admin/vaccines/:id exclui vacina nao vinculada', async () => {
  const res = await request(app).delete('/admin/vaccines/1')
    .set('Cookie', session).set(adminHeader);
  expect(res.status).toBe(200);
  expect(repo.deleteIfUnlinked).toHaveBeenCalledWith(1);
});

test('DELETE /admin/vaccines/:id bloqueia vacina vinculada', async () => {
  repo.deleteIfUnlinked.mockResolvedValue('linked');
  const res = await request(app).delete('/admin/vaccines/1')
    .set('Cookie', session).set(adminHeader);
  expect(res.status).toBe(409);
});

test('DELETE /admin/vaccines/:id inexistente retorna 404', async () => {
  repo.deleteIfUnlinked.mockResolvedValue('not_found');
  const res = await request(app).delete('/admin/vaccines/99')
    .set('Cookie', session).set(adminHeader);
  expect(res.status).toBe(404);
});

test('GET /admin/vaccines trata erro 500 sem expor detalhes', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    repo.findAll.mockRejectedValue(new Error('segredo interno do banco'));
    const res = await request(app).get('/admin/vaccines')
      .set('Cookie', session);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Erro interno do servidor.' });
  } finally {
    spy.mockRestore();
  }
});
