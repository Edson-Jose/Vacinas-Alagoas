'use strict';

const request = require('supertest');
const app = require('../src/app');

test('painel possui formulario de associacoes documentadas', async () => {
  const res = await request(app).get('/admin');
  expect(res.status).toBe(200);
  for (const id of ['link-form', 'link-city', 'link-point', 'link-vaccine', 'link-source-url', 'link-verified-at', 'link-table-body']) {
    expect(res.text).toContain(`id="${id}"`);
  }
});

test('JavaScript chama API protegida para listar e salvar vinculos', async () => {
  const res = await request(app).get('/admin/admin.js');
  expect(res.status).toBe(200);
  expect(res.text).toContain("'/admin/vaccination-links'");
  expect(res.text).toContain("'X-Vacina-Admin': '1'");
  expect(res.text).toContain("method: isEditing ? 'PUT' : 'POST'");
});

test('painel conserva login e formulario CRUD de vacinas', async () => {
  const res = await request(app).get('/admin');
  expect(res.status).toBe(200);
  expect(res.text).toContain('id="login-form"');
  expect(res.text).toContain('id="vaccine-form"');
});
