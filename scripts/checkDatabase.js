
'use strict';

const pool = require('../src/config/database');

async function checkDatabase() {
  try {
    // Consulta as informacoes da conexao
    const databaseResult = await pool.query(`
      SELECT current_database() AS database_name,
             current_user AS user_name,
             current_setting('server_encoding') AS encoding
    `);

    const database = databaseResult.rows[0];

    // Confere se conectamos ao banco correto
    if (database.database_name !== 'vaccination_alagoas') {
      throw new Error(
        'Conectado ao banco errado: verifique DB_NAME no .env.'
      );
    }

    // Consulta os municipios cadastrados
    const cityResult = await pool.query(`
      SELECT name, ibge_code
      FROM cities
      ORDER BY name
    `);

    console.log(
      'Conexao com PostgreSQL realizada com sucesso!'
    );

    console.log('Banco:', database.database_name);
    console.log('Usuario:', database.user_name);
    console.log('Codificacao:', database.encoding);

    console.log(
      'Cidades cadastradas:',
      cityResult.rowCount
    );

    for (const city of cityResult.rows) {
      console.log(
        `- ${city.name} (${city.ibge_code})`
      );
    }

    // Verifica a acentuacao de Maceio
    const maceio = cityResult.rows.find(
      city => city.ibge_code === '2704302'
    );

    if (maceio && maceio.name !== 'Macei\u00f3') {
      console.warn(
        'ATENCAO: confira a acentuacao de Maceio no banco.'
      );
    }

  } catch (error) {
    console.error(
      'Falha na verificacao da conexao.'
    );

    console.error(
      'Detalhe local:',
      error.message
    );

    process.exitCode = 1;

  } finally {
    // Encerra as conexoes apos o teste
    await pool.end();
  }
}

checkDatabase();
