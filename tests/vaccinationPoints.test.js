
'use strict';

// Simula os dois Repositories utilizados neste endpoint
jest.mock('../src/repositories/cityRepository', () => ({
  findAll: jest.fn(),
  findById: jest.fn()
}));

jest.mock(
  '../src/repositories/vaccinationRepository',
  () => ({
    findByCityId: jest.fn()
  })
);

const request = require('supertest');

const app = require('../src/app');

const cityRepository = require(
  '../src/repositories/cityRepository'
);

const vaccinationRepository = require(
  '../src/repositories/vaccinationRepository'
);

// Dados artificiais utilizados somente nos testes
const testCity = {
  id: 1,
  name: 'Cidade de Teste',
  state: 'Alagoas',
  ibgeCode: '0000001',
  sourceUrl: 'https://example.invalid/cidade',
  verifiedAt: '2026-01-01'
};

const testPoint = {
  id: 10,
  cityId: 1,
  name: 'Unidade Simulada de Teste',
  address: null,
  neighborhood: null,
  phone: null,
  openingHours: null,
  sourceUrl: 'https://example.invalid/unidade',
  verifiedAt: '2026-01-01',
  vaccines: ['Vacina Simulada']
};

// Prepara os mocks antes de cada teste
beforeEach(() => {
  jest.resetAllMocks();

  cityRepository.findById.mockImplementation(
    async (id) => {
      return id === 1 ? testCity : null;
    }
  );

  vaccinationRepository.findByCityId
    .mockResolvedValue([]);
});

describe('GET /vaccination-points/:cityId', () => {

  test('deve listar pontos de uma cidade existente', async () => {

    vaccinationRepository.findByCityId
      .mockResolvedValue([testPoint]);

    const response = await request(app)
      .get('/vaccination-points/1');

    expect(response.status).toBe(200);

    expect(response.headers['content-type'])
      .toMatch(/json/);

    expect(response.body).toEqual({
      success: true,
      data: [testPoint]
    });

    expect(response.body.data[0].vaccines)
      .toEqual(['Vacina Simulada']);

    expect(vaccinationRepository.findByCityId)
      .toHaveBeenCalledWith(1);
  });

  test('deve retornar lista vazia quando a cidade nao possui pontos', async () => {

    const response = await request(app)
      .get('/vaccination-points/1');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      data: []
    });

    expect(cityRepository.findById)
      .toHaveBeenCalledWith(1);
  });

  test('deve retornar HTTP 404 para cidade inexistente', async () => {

    const response = await request(app)
      .get('/vaccination-points/999');

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      success: false,
      message: 'Cidade não encontrada.'
    });

    // Nao consulta pontos se a cidade nao existe
    expect(vaccinationRepository.findByCityId)
      .not.toHaveBeenCalled();
  });

  test.each([
    'abc',
    '0',
    '-2',
    '1.5'
  ])('deve retornar HTTP 400 para o ID %s', async (id) => {

    const response = await request(app)
      .get(`/vaccination-points/${id}`);

    expect(response.status).toBe(400);

    expect(response.body.success).toBe(false);

    expect(response.body.message)
      .toMatch(/ID da cidade/);

    // IDs invalidos nao devem consultar o banco
    expect(cityRepository.findById)
      .not.toHaveBeenCalled();

    expect(vaccinationRepository.findByCityId)
      .not.toHaveBeenCalled();
  });

  test('deve retornar HTTP 500 sem expor detalhes internos', async () => {

    const log = jest.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      vaccinationRepository.findByCityId
        .mockRejectedValue(
          new Error('Falha privada simulada')
        );

      const response = await request(app)
        .get('/vaccination-points/1');

      expect(response.status).toBe(500);

      expect(response.body).toEqual({
        success: false,
        message: 'Erro interno do servidor.'
      });

      expect(JSON.stringify(response.body))
        .not.toContain('Falha privada simulada');

    } finally {
      log.mockRestore();
    }
  });

});
