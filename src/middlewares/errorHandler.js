'use strict';

const AppError = require('../errors/AppError');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'JSON inválido.'
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Corpo da requisição muito grande.'
    });
  }

  console.error('[ERRO INTERNO]', error);

  return res.status(500).json({
    success: false,
    message: 'Erro interno do servidor.'
  });
}

module.exports = errorHandler;
