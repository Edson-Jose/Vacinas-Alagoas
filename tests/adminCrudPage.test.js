'use strict';

const request = require('supertest');
const app = require('../src/app');

describe('Interface do CRUD administrativo de vacinas', () => {
  test('GET /admin exibe campos e tabela do CRUD', async () => {
    const response = await request(app).get('/admin');
    expect(response.status).toBe(200);
    expect(response.text).toContain('id="vaccine-form"');
    expect(response.text).toContain('id="vaccine-name"');
    expect(response.text).toContain('id="vaccine-description"');
    expect(response.text).toContain('id="vaccine-table-body"');
  });

  test('JavaScript conecta a interface aos endpoints administrativos', async () => {
    const response = await request(app).get('/admin/admin.js');
    expect(response.status).toBe(200);
    expect(response.text).toContain("'/admin/vaccines'");
    expect(response.text).toContain("'X-Vacina-Admin': '1'");
    expect(response.text).toContain("method: isEditing ? 'PUT' : 'POST'");
    expect(response.text).toContain("method: 'DELETE'");
  });

  test('Página do painel continua contendo o login', async () => {
    const response = await request(app).get('/admin');
    expect(response.status).toBe(200);
    expect(response.text).toContain('id="login-form"');
    expect(response.text).toContain('id="logout-button"');
  });
});
