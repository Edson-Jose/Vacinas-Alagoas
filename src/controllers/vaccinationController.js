
'use strict';

// Importa o Service dos pontos de vacinacao
const vaccinationService = require(
  '../services/vaccinationService'
);

// Controller para consultar pontos por cidade
async function getVaccinationPointsByCityId(
  req,
  res,
  next
) {
  try {
    // Recupera o ID informado na URL
    const { cityId } = req.params;

    // Consulta os pontos pelo Service
    const points = await vaccinationService
      .getVaccinationPointsByCityId(cityId);

    // Retorna a resposta JSON
    return res.status(200).json({
      success: true,
      data: points
    });

  } catch (error) {
    // Encaminha o erro para o middleware
    return next(error);
  }
}

// Exporta o Controller
module.exports = {
  getVaccinationPointsByCityId
};
