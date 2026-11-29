
'use strict';

// Simula o Repository antes de importar a aplicacao
jest.mock('../src/repositories/cityRepository', () => ({
  findAll: jest.fn(),
  findById: jest.fn()
}));

const request = require('supertest');

const app = require('../src/app');

const cityRepository = require(
  '../src/repositories/cityRepository'
);

// Dados inteiramente ficticios e exclusivos dos testes
const testCities = [
  {
    id: 1,
    name: 'Cidade de Teste A',
    state: 'Alagoas',
    ibgeCode: '0000001',
    sourceUrl: 'https://example.invalid/cidade-a',
    verifiedAt: '2026-01-01'
  },
  {
    id: 2,
    name: 'Cidade de Teste B',
    state: 'Alagoas',
    ibgeCode: '0000002',
    sourceUrl: 'https://example.invalid/cidade-b',
    verifiedAt: '2026-01-01'
  }
];

// Prepara os dados antes de cada teste
beforeEach(() => {
  jest.resetAllMocks();

  cityRepository.findAll.mockResolvedValue(
    testCities
  );

  cityRepository.findById.mockImplementation(
    async (id) => {
      return testCities.find(
        city => city.id === id
      ) || null;
    }
  );
});

// Testes da listagem de cidades
describe('GET /cities', () => {

  test('deve listar cidades com HTTP 200', async () => {
    const response = await request(app)
      .get('/cities');

    expect(response.status).toBe(200);

    expect(response.headers['content-type'])
      .toMatch(/json/);

    expect(response.body).toEqual({
      success: true,
      data: testCities
    });

    expect(cityRepository.findAll)
      .toHaveBeenCalledTimes(1);
  });

  test('deve retornar lista vazia quando nao houver cidades', async () => {
    cityRepository.findAll.mockResolvedValue([]);

    const response = await request(app)
      .get('/cities');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: []
    });
  });

  test('deve retornar HTTP 500 sem expor erros internos', async () => {
    const log = jest.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      cityRepository.findAll.mockRejectedValue(
        new Error('Falha interna simulada')
      );

      const response = await request(app)
        .get('/cities');

      expect(response.status).toBe(500);

      expect(response.body).toEqual({
        success: false,
        message: 'Erro interno do servidor.'
      });

      expect(JSON.stringify(response.body))
        .not.toContain('Falha interna simulada');

    } finally {
      log.mockRestore();
    }
  });
});

// Testes da consulta individual
describe('GET /cities/:id', () => {

  test('deve consultar uma cidade existente', async () => {
    const response = await request(app)
      .get('/cities/1');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: testCities[0]
    });

    expect(cityRepository.findById)
      .toHaveBeenCalledWith(1);
  });

  test('deve retornar HTTP 404 para cidade inexistente', async () => {
    const response = await request(app)
      .get('/cities/999');

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      success: false,
      message: 'Cidade não encontrada.'
    });
  });

  test.each([
    'abc',
    '0',
    '-5',
    '1.5',
    '9007199254740992'
  ])('deve retornar HTTP 400 para o ID %s', async (id) => {

    const response = await request(app)
      .get(`/cities/${id}`);

    expect(response.status).toBe(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message)
      .toMatch(/ID da cidade/);

    // A consulta nao deve chegar ao Repository
    expect(cityRepository.findById)
      .not.toHaveBeenCalled();
  });
});

// Teste de rota inexistente
describe('Rotas inexistentes', () => {

  test('deve retornar HTTP 404', async () => {
    const response = await request(app)
      .get('/rota-inexistente');

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      success: false,
      message: 'Rota não encontrada.'
    });
  });

});
