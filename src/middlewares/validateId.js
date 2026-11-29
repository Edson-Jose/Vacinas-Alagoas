
'use strict';

const AppError = require('../errors/AppError');

// Cria um middleware para validar um parametro de ID
function validateId(paramName) {
  return function (req, res, next) {
    const rawId = req.params[paramName];

    // Verifica se o ID contem apenas
    // numeros inteiros positivos
    if (
      typeof rawId !== 'string' ||
      !/^[1-9]\d*$/.test(rawId)
    ) {
      return next(
        new AppError(
          'ID da cidade inválido. Informe um número inteiro positivo.',
          400
        )
      );
    }

    const id = Number(rawId);

    // Verifica se o numero pode ser
    // representado com seguranca no JavaScript
    if (!Number.isSafeInteger(id)) {
      return next(
        new AppError(
          'ID da cidade fora do limite permitido.',
          400
        )
      );
    }

    // Continua para o Controller
    return next();
  };
}

module.exports = validateId;
