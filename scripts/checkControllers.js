
'use strict';

const assert = require('node:assert/strict');

const pool = require('../src/config/database');

const cityController = require(
  '../src/controllers/cityController'
);

const vaccinationController = require(
  '../src/controllers/vaccinationController'
);

// Simula os objetos req, res e next do Express
async function executeController(controller, params = {}) {
  const req = { params };

  const response = {
    statusCode: 200,
    body: null,
    error: null
  };

  const res = {
    status(code) {
      response.statusCode = code;
      return this;
    },

    json(data) {
      response.body = data;
      return this;
    }
  };

  function next(error) {
    response.error = error;
  }

  await controller(req, res, next);

  return response;
}

async function checkControllers() {
  try {
    console.log('=== TESTE DOS CONTROLLERS ===');

    // TESTE 1 - Listar cidades
    console.log('\n1. Listando cidades...');

    const allCities = await executeController(
      cityController.listCities
    );

    assert.equal(allCities.statusCode, 200);
    assert.equal(allCities.body.success, true);
    assert.ok(Array.isArray(allCities.body.data));
    assert.equal(allCities.error, null);

    console.log(
      'OK:',
      allCities.body.data.length,
      'cidades retornadas.'
    );

    // Localiza Maceio pelo codigo IBGE
    const maceio = allCities.body.data.find(
      city => city.ibgeCode === '2704302'
    );

    assert.ok(maceio, 'Maceio nao encontrada.');

    // TESTE 2 - Consultar cidade existente
    console.log('\n2. Consultando Maceio...');

    const cityResponse = await executeController(
      cityController.getCityById,
      { id: String(maceio.id) }
    );

    assert.equal(cityResponse.statusCode, 200);
    assert.equal(cityResponse.body.success, true);
    assert.equal(
      cityResponse.body.data.ibgeCode,
      '2704302'
    );
    assert.equal(cityResponse.error, null);

    console.log(
      'OK:',
      cityResponse.body.data.name
    );

    // TESTE 3 - Cidade inexistente
    console.log('\n3. Testando cidade inexistente...');

    const missingCity = await executeController(
      cityController.getCityById,
      { id: '999999999' }
    );

    assert.equal(missingCity.body, null);
    assert.equal(missingCity.error.statusCode, 404);

    console.log('OK: erro 404 encaminhado.');

    // TESTE 4 - Identificador invalido
    console.log('\n4. Testando ID invalido...');

    const invalidCity = await executeController(
      cityController.getCityById,
      { id: 'abc' }
    );

    assert.equal(invalidCity.body, null);
    assert.equal(invalidCity.error.statusCode, 400);

    console.log('OK: erro 400 encaminhado.');

    // TESTE 5 - Pontos de cidade existente
    console.log('\n5. Consultando pontos de Maceio...');

    const pointsResponse = await executeController(
      vaccinationController.getVaccinationPointsByCityId,
      { cityId: String(maceio.id) }
    );

    assert.equal(pointsResponse.statusCode, 200);
    assert.equal(pointsResponse.body.success, true);
    assert.ok(Array.isArray(pointsResponse.body.data));
    assert.equal(pointsResponse.error, null);

    console.log(
      'OK:',
      pointsResponse.body.data.length,
      'pontos encontrados.'
    );

    // TESTE 6 - Pontos de cidade inexistente
    console.log(
      '\n6. Testando pontos de cidade inexistente...'
    );

    const missingPoints = await executeController(
      vaccinationController.getVaccinationPointsByCityId,
      { cityId: '999999999' }
    );

    assert.equal(missingPoints.body, null);
    assert.equal(missingPoints.error.statusCode, 404);

    console.log('OK: erro 404 encaminhado.');

    // TESTE 7 - ID invalido na consulta dos pontos
    console.log('\n7. Testando ID invalido nos pontos...');

    const invalidPoints = await executeController(
      vaccinationController.getVaccinationPointsByCityId,
      { cityId: 'abc' }
    );

    assert.equal(invalidPoints.body, null);
    assert.equal(invalidPoints.error.statusCode, 400);

    console.log('OK: erro 400 encaminhado.');

    console.log(
      '\nTODOS OS TESTES DOS CONTROLLERS PASSARAM!'
    );

  } catch (error) {
    console.error(
      '\nFALHA NO TESTE:',
      error.message
    );

    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

checkControllers();
