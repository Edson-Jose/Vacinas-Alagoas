'use strict';

const express = require('express');
const AppError = require('../errors/AppError');
const controller = require('../controllers/adminAuthController');
const requireAdmin = require('../middlewares/requireAdmin');

const router = express.Router();

// Somente requisições da mesma origem podem alterar a sessão.
function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  const expectedOrigin = `${req.protocol}://${req.get('host')}`;

  if (origin && origin !== expectedOrigin) {
    return next(new AppError('Origem não permitida.', 403));
  }

  return next();
}

// Limitador básico para o ambiente local de desenvolvimento.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function limitLogin(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';

  if (attempts.size > 500) {
    for (const [ip, record] of attempts) {
      if (record.expiresAt <= now) attempts.delete(ip);
    }
    if (attempts.size > 500) attempts.clear();
  }

  let record = attempts.get(key);
  if (!record || record.expiresAt <= now) {
    record = { count: 0, expiresAt: now + WINDOW_MS };
  }

  if (record.count >= MAX_ATTEMPTS) {
    return res.status(429).json({
      success: false,
      message: 'Muitas tentativas. Tente novamente mais tarde.'
    });
  }

  record.count += 1;
  attempts.set(key, record);
  return next();
}

// POST /admin/auth/login
router.post('/login', sameOrigin, limitLogin, controller.login);

// GET /admin/auth/me
router.get('/me', requireAdmin, controller.me);

// POST /admin/auth/logout
router.post('/logout', sameOrigin, controller.logout);

module.exports = router;
