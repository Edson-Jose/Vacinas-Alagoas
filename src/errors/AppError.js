
'use strict';

// Representa erros conhecidos da aplicacao
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);

    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
