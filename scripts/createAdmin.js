
'use strict';

const readline = require('node:readline');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const pool = require('../src/config/database');

const scryptAsync = promisify(crypto.scrypt);

// Recebe uma senha sem mostrar os caracteres
function readPassword(message) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;

    if (!input.isTTY || !output.isTTY) {
      return reject(
        new Error('Execute este script em um terminal interativo.')
      );
    }

    let value = '';
    const previousRawMode = Boolean(input.isRaw);

    readline.emitKeypressEvents(input);

    function cleanup() {
      input.removeListener('keypress', onKeypress);
      input.setRawMode(previousRawMode);
      input.pause();
    }

    function onKeypress(character, key = {}) {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        output.write('\n');

        return reject(
          new Error('Operação cancelada.')
        );
      }

      if (key.name === 'return' || key.name === 'enter') {
        cleanup();
        output.write('\n');

        return resolve(value);
      }

      if (key.name === 'backspace') {
        const characters = Array.from(value);

        if (characters.length > 0) {
          characters.pop();
          value = characters.join('');
          output.write('\b \b');
        }

        return;
      }

      if (
        key.ctrl ||
        key.meta ||
        !character ||
        /[\u0000-\u001f\u007f]/.test(character)
      ) {
        return;
      }

      if (
        ['up', 'down', 'left', 'right', 'delete']
          .includes(key.name)
      ) {
        return;
      }

      value += character;
      output.write('*'.repeat(Array.from(character).length));
    }

    output.write(message);

    input.setRawMode(true);
    input.resume();
    input.on('keypress', onKeypress);
  });
}

async function createAdmin() {
  try {
    const username = process.argv[2];

    if (
      !username ||
      !/^[A-Za-z0-9._-]{3,50}$/.test(username)
    ) {
      throw new Error(
        'Informe um usuário com 3 a 50 caracteres. ' +
        'Use letras, números, ponto, hífen ou sublinhado.'
      );
    }

    console.log('=== CADASTRO DE ADMINISTRADOR ===');
    console.log(`Usuário: ${username}`);

    const password = await readPassword(
      'Digite uma senha forte (mínimo 6 caracteres): '
    );

    const confirmation = await readPassword(
      'Confirme a senha: '
    );

    if (password !== confirmation) {
      throw new Error('As senhas não coincidem.');
    }

    if (
      password.trim().length < 6 ||
      password.length > 128
    ) {
      throw new Error(
        'A senha deve possuir entre 6 e 128 caracteres.'
      );
    }

    // Cada conta recebe um salt aleatorio
    const salt = crypto.randomBytes(16).toString('hex');

    const N = 16384;
    const r = 8;
    const p = 1;

    const derivedKey = await scryptAsync(
      password,
      salt,
      64,
      { N, r, p }
    );

    // O hash inclui os parametros usados
    const passwordHash = [
      'scrypt',
      N,
      r,
      p,
      salt,
      derivedKey.toString('hex')
    ].join('$');

    const result = await pool.query(
      `
        INSERT INTO public.admin_users
          (username, password_hash)
        VALUES ($1, $2)
        RETURNING id, username, is_active
      `,
      [username, passwordHash]
    );

    console.log('\nAdministrador criado com sucesso!');
    console.log('ID:', result.rows[0].id);
    console.log('Usuário:', result.rows[0].username);
    console.log('Ativo:', result.rows[0].is_active);
    console.log('Senha armazenada como hash.');

  } catch (error) {
    if (error.code === '23505') {
      console.error(
        'Erro: já existe um administrador com esse usuário.'
      );
    } else {
      console.error('Erro:', error.message);
    }

    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

createAdmin();
