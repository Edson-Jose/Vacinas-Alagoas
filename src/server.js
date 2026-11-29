
'use strict';

const app = require('./app');

const pool = require('./config/database');

// Inicia o servidor da API
async function startServer() {
  try {
    // Le a porta definida no ambiente
    const port = Number(process.env.PORT || 3000);

    // Valida a porta HTTP
    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new Error(
        'PORT deve ser um numero entre 1 e 65535.'
      );
    }

    // Verifica a conexao com PostgreSQL
    await pool.query('SELECT 1');

    // Inicia o servidor HTTP
    const server = app.listen(port, () => {
      console.log('===================================');
      console.log(' API DE VACINACAO DE ALAGOAS');
      console.log('===================================');
      console.log('Servidor iniciado com sucesso!');
      console.log(`Endereco: http://localhost:${port}`);
      console.log('Banco: vaccination_alagoas');
      console.log('PostgreSQL: conectado');
      console.log('===================================');
    });

    // Trata falhas ao abrir a porta HTTP
    server.on('error', async (error) => {
      console.error(
        'Falha ao iniciar o servidor HTTP:',
        error.message
      );

      process.exitCode = 1;

      try {
        await pool.end();
      } catch {
        console.error(
          'Falha ao encerrar conexoes do PostgreSQL.'
        );
      }
    });

  } catch (error) {
    console.error(
      'Falha ao iniciar a API:',
      error.message
    );

    process.exitCode = 1;

    try {
      await pool.end();
    } catch {
      console.error(
        'Falha ao encerrar conexoes do PostgreSQL.'
      );
    }
  }
}

startServer();
