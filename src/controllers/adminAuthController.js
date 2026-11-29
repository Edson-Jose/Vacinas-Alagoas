'use strict';

const authService = require('../services/adminAuthService');

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/admin'
  };
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};
    const result = await authService.login(username, password);

    res.cookie(authService.COOKIE_NAME, result.token, {
      ...cookieOptions(),
      maxAge: authService.SESSION_DURATION_MS
    });

    return res.status(200).json({
      success: true,
      data: { user: result.user }
    });
  } catch (error) {
    return next(error);
  }
}

function me(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: req.admin }
  });
}

async function logout(req, res, next) {
  try {
    await authService.logout(req);
    res.clearCookie(authService.COOKIE_NAME, cookieOptions());

    return res.status(200).json({
      success: true,
      data: { message: 'Sessão encerrada.' }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { login, me, logout };
