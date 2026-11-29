'use strict';

const authService = require('../services/adminAuthService');

async function requireAdmin(req, res, next) {
  try {
    req.admin = await authService.getAuthenticatedUser(req);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = requireAdmin;
