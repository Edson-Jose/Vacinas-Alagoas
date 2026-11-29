
'use strict';

const pool = require('../src/config/database');

const cityRepository = require(
  '../src/repositories/cityRepository'
);

const vaccinationRepository = require(
  '../src/repositories/vaccinationRepository'
);

async function checkRepositories() {
  try {
    console.log('=== TESTE DOS REPOSITORIES ===');

    // TESTE 1 - Consultar todas as cidades
    console.log('\n1. Consultando cidades...');

    const cities = await cityRepository.findAll();

    if (!Array.isArray(cities)) {
      throw new Error(
        'findAll deveria retornar um array.'
      );
    }

    console.log('Total de cidades:', cities.length);

    for (const city of cities) {
      console.log(
        `${city.id} - ${city.name} (${city.ibgeCode})`
      );
    }

    // Localiza Maceio pelo codigo oficial do IBGE
    const maceio = cities.find(
      city => city.ibgeCode === '2704302'
    );

    if (!maceio) {
      throw new Error(
        'Maceio nao foi encontrada no banco.'
      );
    }

    // TESTE 2 - Consultar cidade existente
    console.log('\n2. Consultando Maceio por ID...');

    const city = await cityRepository.findById(
      maceio.id
    );

    if (!city || city.ibgeCode !== '2704302') {
      throw new Error(
        'A consulta por ID retornou dados incorretos.'
      );
    }

    console.log('Cidade:', city.name);
    console.log('Estado:', city.state);
    console.log('Codigo IBGE:', city.ibgeCode);

    // TESTE 3 - Consultar cidade inexistente
    console.log('\n3. Consultando cidade inexistente...');

    const nonexistentCity =
      await cityRepository.findById(-1);

    if (nonexistentCity !== null) {
      throw new Error(
        'Uma cidade inexistente deveria retornar null.'
      );
    }

    console.log(
      'OK: cidade inexistente retornou null.'
    );

    // TESTE 4 - Consultar pontos de vacinacao
    console.log('\n4. Consultando pontos de Maceio...');

    const points =
      await vaccinationRepository.findByCityId(
        maceio.id
      );

    if (!Array.isArray(points)) {
      throw new Error(
        'Os pontos deveriam ser retornados em array.'
      );
    }

    console.log('Total de pontos:', points.length);
    console.log('Pontos:', JSON.stringify(points));

    // TESTE 5 - Consultar pontos de ID inexistente
    console.log('\n5. Consultando pontos de ID inexistente...');

    const nonexistentPoints =
      await vaccinationRepository.findByCityId(-1);

    if (
      !Array.isArray(nonexistentPoints) ||
      nonexistentPoints.length !== 0
    ) {
      throw new Error(
        'A consulta deveria retornar um array vazio.'
      );
    }

    console.log(
      'OK: nenhum ponto retornado.'
    );

    console.log(
      '\nTODOS OS TESTES DOS REPOSITORIES PASSARAM!'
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

checkRepositories();
