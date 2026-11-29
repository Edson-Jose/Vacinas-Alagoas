'use strict';

const AppError = require('../errors/AppError');

// Bloqueia formularios de outros sites e requisicoes administrativas
// sem o cabecalho customizado usado pela interface do Vacina Alagoas.
function adminWriteGuard(req, res, next) {
  const origin = req.get('origin');
  const expectedOrigin = `${req.protocol}://${req.get('host')}`;

  if (origin && origin !== expectedOrigin) {
    return next(new AppError('Origem nao permitida.', 403));
  }

  if (req.get('x-vacina-admin') !== '1') {
    return next(new AppError('Cabecalho administrativo obrigatorio.', 403));
  }

  if ((req.method === 'POST' || req.method === 'PUT') &&
      !req.is('application/json')) {
    return next(new AppError('Envie Content-Type: application/json.', 415));
  }

  return next();
}

module.exports = adminWriteGuard;
