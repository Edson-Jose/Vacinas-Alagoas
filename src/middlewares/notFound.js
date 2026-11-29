
'use strict';

const AppError = require('../errors/AppError');

// Trata requisicoes para rotas inexistentes
function notFound(req, res, next) {
  return next(
    new AppError(
      'Rota não encontrada.',
      404
    )
  );
}

module.exports = notFound;
