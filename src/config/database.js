
'use strict';

const path = require('node:path');
const { Pool } = require('pg');
const dotenv = require('dotenv');

// Carrega as configuracoes do arquivo .env
const envResult = dotenv.config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true
});

if (envResult.error) {
  throw new Error(
    'Arquivo .env nao encontrado na pasta principal do projeto.'
  );
}

// Verifica as variaveis obrigatorias
const requiredVariables = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD'
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Variavel de ambiente obrigatoria ausente: ${variable}`
    );
  }
}

// Valida a porta configurada
const port = Number(process.env.DB_PORT);

if (
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  throw new Error(
    'DB_PORT deve ser um numero entre 1 e 65535.'
  );
}

// Configura o pool de conexoes PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST,
  port,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,

  max: 5,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 5000
});

// Trata falhas em conexoes ociosas
pool.on('error', () => {
  console.error(
    'Ocorreu uma falha em uma conexao ociosa do PostgreSQL.'
  );
});

// Disponibiliza o pool para os outros arquivos
module.exports = pool;
