
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true
});

const port = process.env.PORT || 3000;
const baseUrl = `http://localhost:${port}`;

// Realiza uma requisicao e verifica a resposta
async function checkResponse(route, expectedStatus) {
  const response = await fetch(`${baseUrl}${route}`);

  const contentType =
    response.headers.get('content-type') || '';

  assert.match(
    contentType,
    /application\/json/i,
    'A resposta deveria ser JSON.'
  );

  const body = await response.json();

  assert.equal(
    response.status,
    expectedStatus,
    `Status incorreto na rota ${route}`
  );

  assert.equal(
    body.success,
    expectedStatus === 200
  );

  return body;
}

async function checkHttp() {
  console.log('=== TESTES HTTP DA API ===');

  // TESTE 1 - Lista de cidades
  console.log('\n1. GET /cities');

  const cities = await checkResponse('/cities', 200);

  assert.ok(Array.isArray(cities.data));

  const maceio = cities.data.find(
    city => city.ibgeCode === '2704302'
  );

  assert.ok(maceio, 'Maceio nao encontrada.');

  console.log(
    `OK: ${cities.data.length} cidades retornadas.`
  );

  // TESTE 2 - Cidade existente
  console.log('\n2. GET /cities/:id');

  const city = await checkResponse(
    `/cities/${maceio.id}`,
    200
  );

  assert.equal(city.data.ibgeCode, '2704302');

  console.log('OK: cidade encontrada.');

  // TESTE 3 - Cidade inexistente
  console.log('\n3. Cidade inexistente');

  const missingCity = await checkResponse(
    '/cities/999999999',
    404
  );

  assert.equal(
    missingCity.message,
    'Cidade não encontrada.'
  );

  console.log('OK: HTTP 404.');

  // TESTE 4 - IDs invalidos
  console.log('\n4. IDs invalidos');

  const invalidIds = [
    'abc',
    '0',
    '-5',
    '1.5',
    '9007199254740992'
  ];

  for (const id of invalidIds) {
    const result = await checkResponse(
      `/cities/${id}`,
      400
    );

    assert.equal(typeof result.message, 'string');
  }

  console.log('OK: HTTP 400.');

  // TESTE 5 - Pontos de cidade existente
  console.log('\n5. Pontos de Maceio');

  const points = await checkResponse(
    `/vaccination-points/${maceio.id}`,
    200
  );

  assert.ok(Array.isArray(points.data));

  console.log(
    `OK: ${points.data.length} pontos retornados.`
  );

  // TESTE 6 - Pontos de cidade inexistente
  console.log('\n6. Pontos de cidade inexistente');

  await checkResponse(
    '/vaccination-points/999999999',
    404
  );

  console.log('OK: HTTP 404.');

  // TESTE 7 - ID invalido nos pontos
  console.log('\n7. ID invalido nos pontos');

  await checkResponse(
    '/vaccination-points/abc',
    400
  );

  console.log('OK: HTTP 400.');

  // TESTE 8 - Rota inexistente
  console.log('\n8. Rota inexistente');

  const unknownRoute = await checkResponse(
    '/rota-inexistente',
    404
  );

  assert.equal(
    unknownRoute.message,
    'Rota não encontrada.'
  );

  console.log('OK: HTTP 404.');

  console.log(
    '\nTODOS OS TESTES HTTP PASSARAM!'
  );
}

checkHttp().catch((error) => {
  console.error('\nFALHA NO TESTE:', error.message);

  console.error(
    'Verifique se o servidor esta em execucao.'
  );

  process.exitCode = 1;
});
