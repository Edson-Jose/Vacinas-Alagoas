
'use strict';

const cityService = require('../services/cityService');

// Lista todas as cidades
async function listCities(req, res, next) {
  try {
    const cities = await cityService.listCities();

    return res.status(200).json({
      success: true,
      data: cities
    });

  } catch (error) {
    return next(error);
  }
}

// Consulta uma cidade pelo ID
async function getCityById(req, res, next) {
  try {
    const { id } = req.params;

    const city = await cityService.getCityById(id);

    return res.status(200).json({
      success: true,
      data: city
    });

  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listCities,
  getCityById
};
