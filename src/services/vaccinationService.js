
'use strict';

const vaccinationRepository = require(
  '../repositories/vaccinationRepository'
);

const cityService = require(
  './cityService'
);

// Consulta pontos de vacinacao de uma cidade
async function getVaccinationPointsByCityId(rawCityId) {

  // Verifica se o ID e valido e a cidade existe
  const city = await cityService.getCityById(
    rawCityId
  );

  // Consulta os pontos relacionados a cidade
  const points =
    await vaccinationRepository.findByCityId(
      city.id
    );

  // Retorna a lista, mesmo quando vazia
  return points;
}

module.exports = {
  getVaccinationPointsByCityId
};
