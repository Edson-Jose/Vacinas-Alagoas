
'use strict';

const express = require('express');

const vaccinationController = require(
  '../controllers/vaccinationController'
);

const validateId = require(
  '../middlewares/validateId'
);

const router = express.Router();

/**
 * @swagger
 * /vaccination-points/{cityId}:
 *   get:
 *     tags:
 *       - Pontos de vacinacao
 *     summary: Consultar pontos de vacinacao por cidade
 *     description: |
 *       Retorna os pontos cadastrados para uma cidade.
 *       Uma cidade existente sem pontos retorna data vazia.
 *       Uma cidade inexistente retorna HTTP 404.
 *       As vacinas cadastradas nao representam
 *       disponibilidade de estoque em tempo real.
 *     parameters:
 *       - in: path
 *         name: cityId
 *         required: true
 *         description: ID numerico da cidade.
 *         schema:
 *           type: string
 *           pattern: '^[1-9][0-9]*$'
 *         example: '1'
 *     responses:
 *       '200':
 *         description: Consulta realizada com sucesso.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/VaccinationPointsResponse'
 *             example:
 *               success: true
 *               data: []
 *       '400':
 *         description: Identificador invalido.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: ID da cidade inválido. Informe um número inteiro positivo.
 *       '404':
 *         description: Cidade nao encontrada.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: Cidade não encontrada.
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: Erro interno do servidor.
 */

// GET /vaccination-points/:cityId
router.get(
  '/:cityId',
  validateId('cityId'),
  vaccinationController.getVaccinationPointsByCityId
);

module.exports = router;
