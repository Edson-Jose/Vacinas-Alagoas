
'use strict';

const path = require('node:path');
const swaggerJsdoc = require('swagger-jsdoc');

// Caminho dos arquivos que documentam os endpoints
const routesPath = path
  .join(__dirname, '../routes/*.js')
  .replace(/\\/g, '/');

// Configuracao da especificacao OpenAPI
const options = {
  definition: {
    openapi: '3.0.3',

    info: {
      title: 'Vacina Alagoas - API REST',
      version: '1.0.0',
      description:
        'API REST desenvolvida para o Projeto Integrador IV-B. ' +
        'Permite consultar municipios de Alagoas e seus ' +
        'respectivos pontos de vacinacao cadastrados. ' +
        'Os dados devem possuir fontes verificadas. ' +
        'A API nao informa disponibilidade de vacinas em tempo real.'
    },

    servers: [
      {
        url: '/',
        description: 'Servidor atual da API'
      }
    ],

    tags: [
      {
        name: 'Cidades',
        description: 'Consultas de municipios de Alagoas'
      },
      {
        name: 'Pontos de vacinacao',
        description: 'Consultas dos pontos por municipio'
      }
    ],

    components: {
      schemas: {

        City: {
          type: 'object',
          required: [
            'id',
            'name',
            'state',
            'ibgeCode',
            'sourceUrl',
            'verifiedAt'
          ],
          properties: {
            id: {
              type: 'integer',
              format: 'int64',
              example: 1
            },
            name: {
              type: 'string',
              example: 'Maceió'
            },
            state: {
              type: 'string',
              example: 'Alagoas'
            },
            ibgeCode: {
              type: 'string',
              example: '2704302'
            },
            sourceUrl: {
              type: 'string',
              format: 'uri',
              example:
                'https://www.ibge.gov.br/cidades-e-estados/al/maceio.html'
            },
            verifiedAt: {
              type: 'string',
              format: 'date',
              example: '2026-11-20'
            }
          }
        },

        VaccinationPoint: {
          type: 'object',
          required: [
            'id',
            'cityId',
            'name',
            'address',
            'neighborhood',
            'phone',
            'openingHours',
            'sourceUrl',
            'verifiedAt',
            'vaccines'
          ],
          properties: {
            id: {
              type: 'integer',
              format: 'int64'
            },
            cityId: {
              type: 'integer',
              format: 'int64'
            },
            name: {
              type: 'string'
            },
            address: {
              type: 'string',
              nullable: true
            },
            neighborhood: {
              type: 'string',
              nullable: true
            },
            phone: {
              type: 'string',
              nullable: true
            },
            openingHours: {
              type: 'string',
              nullable: true
            },
            sourceUrl: {
              type: 'string',
              format: 'uri'
            },
            verifiedAt: {
              type: 'string',
              format: 'date'
            },
            vaccines: {
              type: 'array',
              description:
                'Vacinas vinculadas ao ponto. ' +
                'Nao representa estoque em tempo real.',
              items: {
                type: 'string'
              },
              example: []
            }
          }
        },

        CitiesResponse: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/City'
              }
            }
          }
        },

        CityResponse: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              $ref: '#/components/schemas/City'
            }
          }
        },

        VaccinationPointsResponse: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/VaccinationPoint'
              }
            }
          }
        },

        ErrorResponse: {
          type: 'object',
          required: ['success', 'message'],
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              example: 'Cidade não encontrada.'
            }
          }
        }

      }
    }
  },

  apis: [routesPath]
};

// Gera a documentacao a partir dos comentarios das rotas
const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
