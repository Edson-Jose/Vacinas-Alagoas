
'use strict';

const assert = require('node:assert/strict');

const pool = require('../src/config/database');

const cityService = require(
  '../src/services/cityService'
);

const vaccinationService = require(
  '../src/services/vaccinationService'
);

const AppError = require(
  '../src/errors/AppError'
);

// Verifica se uma operacao gera o erro esperado
async function expectAppError(promise, statusCode) {
  await assert.rejects(promise, (error) => {
    assert.ok(
      error instanceof AppError,
      'O erro deveria ser do tipo AppError.'
    );

    assert.equal(
      error.statusCode,
      statusCode,
      'O codigo do erro esta incorreto.'
    );

    return true;
  });
}

async function checkServices() {
  try {
    console.log('=== TESTE DOS SERVICES ===');

    // TESTE 1 - Listar cidades
    console.log('\n1. Listando cidades...');

    const cities = await cityService.listCities();

    assert.ok(Array.isArray(cities));

    console.log(
      `OK: ${cities.length} cidades retornadas.`
    );

    // Identifica Maceio pelo codigo IBGE
    const maceio = cities.find(
      city => city.ibgeCode === '2704302'
    );

    assert.ok(
      maceio,
      'Maceio deveria estar cadastrada.'
    );

    // TESTE 2 - Consultar cidade existente
    console.log('\n2. Consultando Maceio...');

    const city = await cityService.getCityById(
      String(maceio.id)
    );

    assert.equal(
      city.ibgeCode,
      '2704302'
    );

    console.log(
      `OK: ${city.name} (${city.ibgeCode}).`
    );

    // TESTE 3 - Cidade inexistente
    console.log('\n3. Testando cidade inexistente...');

    await expectAppError(
      cityService.getCityById('999999999'),
      404
    );

    console.log('OK: erro 404 identificado.');

    // TESTE 4 - Identificador invalido
    console.log('\n4. Testando IDs invalidos...');

    const invalidIds = [
      'abc',
      '0',
      '-5',
      '1.5',
      '1 OR 1=1',
      '9007199254740992'
    ];

    for (const invalidId of invalidIds) {
      await expectAppError(
        cityService.getCityById(invalidId),
        400
      );
    }

    console.log(
      'OK: todos os IDs invalidos geraram erro 400.'
    );

    // TESTE 5 - Pontos de cidade existente
    console.log('\n5. Consultando pontos de Maceio...');

    const points =
      await vaccinationService
        .getVaccinationPointsByCityId(
          maceio.id
        );

    assert.ok(Array.isArray(points));

    console.log(
      `OK: ${points.length} pontos encontrados.`
    );

    console.log(
      'Resultado:',
      JSON.stringify(points)
    );

    // TESTE 6 - Pontos de cidade inexistente
    console.log(
      '\n6. Testando pontos de cidade inexistente...'
    );

    await expectAppError(
      vaccinationService
        .getVaccinationPointsByCityId(
          '999999999'
        ),
      404
    );

    console.log('OK: erro 404 identificado.');

    // TESTE 7 - ID invalido nos pontos
    console.log(
      '\n7. Testando ID invalido nos pontos...'
    );

    await expectAppError(
      vaccinationService
        .getVaccinationPointsByCityId('abc'),
      400
    );

    console.log('OK: erro 400 identificado.');

    console.log(
      '\nTODOS OS TESTES DOS SERVICES PASSARAM!'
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

checkServices();
