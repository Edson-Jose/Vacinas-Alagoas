'use strict';

const request = require('supertest');
const app = require('../src/app');

describe('Interface administrativa', () => {
  test('GET /admin apresenta o formulario de login', async () => {
    const response = await request(app).get('/admin');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.text).toContain('id="login-form"');
  });

  test('GET /admin/ apresenta a interface', async () => {
    const response = await request(app).get('/admin/');
    expect(response.status).toBe(200);
    expect(response.text).toContain('id="dashboard-screen"');
  });

  test('GET /admin/admin.css disponibiliza o CSS', async () => {
    const response = await request(app).get('/admin/admin.css');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/css/);
  });

  test('GET /admin/admin.js disponibiliza o JavaScript', async () => {
    const response = await request(app).get('/admin/admin.js');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/javascript/);
  });
});
