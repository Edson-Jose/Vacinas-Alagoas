
'use strict';

const cityRepository = require(
  '../repositories/cityRepository'
);

const AppError = require(
  '../errors/AppError'
);

// Valida e converte o ID recebido
function validateCityId(rawId) {
  let value = '';

  if (typeof rawId === 'string') {
    value = rawId;
  } else if (
    typeof rawId === 'number' &&
    Number.isSafeInteger(rawId)
  ) {
    value = String(rawId);
  }

  // Aceita apenas numeros inteiros positivos
  if (!/^[1-9]\d*$/.test(value)) {
    throw new AppError(
      'ID da cidade inválido. Informe um número inteiro positivo.',
      400
    );
  }

  const id = Number(value);

  // Impede identificadores fora do limite seguro
  if (!Number.isSafeInteger(id)) {
    throw new AppError(
      'ID da cidade fora do limite permitido.',
      400
    );
  }

  return id;
}

// Lista todas as cidades
async function listCities() {
  return cityRepository.findAll();
}

// Consulta uma cidade especifica
async function getCityById(rawId) {
  const id = validateCityId(rawId);

  const city = await cityRepository.findById(id);

  if (!city) {
    throw new AppError(
      'Cidade não encontrada.',
      404
    );
  }

  return city;
}

module.exports = {
  listCities,
  getCityById
};
