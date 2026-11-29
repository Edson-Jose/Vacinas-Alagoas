
'use strict';

const express = require('express');

const cityController = require(
  '../controllers/cityController'
);

const validateId = require(
  '../middlewares/validateId'
);

const router = express.Router();

/**
 * @swagger
 * /cities:
 *   get:
 *     tags:
 *       - Cidades
 *     summary: Listar todas as cidades
 *     description: Retorna os municipios cadastrados em Alagoas.
 *     responses:
 *       '200':
 *         description: Cidades retornadas com sucesso.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CitiesResponse'
 *             example:
 *               success: true
 *               data:
 *                 - id: 1
 *                   name: Maceió
 *                   state: Alagoas
 *                   ibgeCode: '2704302'
 *                   sourceUrl: https://www.ibge.gov.br/cidades-e-estados/al/maceio.html
 *                   verifiedAt: '2026-11-20'
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// GET /cities
router.get(
  '/',
  cityController.listCities
);

/**
 * @swagger
 * /cities/{id}:
 *   get:
 *     tags:
 *       - Cidades
 *     summary: Consultar cidade por ID
 *     description: Retorna os detalhes de uma cidade especifica.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Identificador da cidade.
 *         schema:
 *           type: string
 *           pattern: '^[1-9][0-9]*$'
 *         example: '1'
 *     responses:
 *       '200':
 *         description: Cidade encontrada.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CityResponse'
 *       '400':
 *         description: Identificador invalido.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       '404':
 *         description: Cidade nao encontrada.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       '500':
 *         description: Erro interno do servidor.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

// GET /cities/:id
router.get(
  '/:id',
  validateId('id'),
  cityController.getCityById
);

module.exports = router;
