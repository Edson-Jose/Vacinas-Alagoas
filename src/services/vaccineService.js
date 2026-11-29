'use strict';

const AppError = require('../errors/AppError');
const repository = require('../repositories/vaccineRepository');

function parseVaccineId(rawId) {
  if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) {
    throw new AppError('ID da vacina invalido. Informe um inteiro positivo.', 400);
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id)) {
    throw new AppError('ID da vacina fora do limite permitido.', 400);
  }
  return id;
}

function validatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Envie um objeto JSON com nome e descricao.', 400);
  }

  if (typeof body.name !== 'string') {
    throw new AppError('O nome da vacina e obrigatorio.', 400);
  }

  const name = body.name.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 100) {
    throw new AppError('O nome deve conter entre 2 e 100 caracteres.', 400);
  }

  const rawDescription = body.description;
  if (rawDescription !== undefined && rawDescription !== null &&
      typeof rawDescription !== 'string') {
    throw new AppError('A descricao deve ser um texto ou null.', 400);
  }
  const description = typeof rawDescription === 'string'
    ? rawDescription.trim() || null
    : null;

  if (description && description.length > 1000) {
    throw new AppError('A descricao deve ter no maximo 1000 caracteres.', 400);
  }

  return { name, description };
}

function translateDbError(error) {
  if (error.code === '23505') {
    throw new AppError('Ja existe uma vacina com esse nome.', 409);
  }
  if (error.code === '22001') {
    throw new AppError('Nome ou descricao excede o limite do banco.', 400);
  }
  if (error.code === '23503') {
    throw new AppError('Vacina vinculada a uma unidade; nao e possivel excluir.', 409);
  }
  throw error;
}

async function listVaccines() {
  return repository.findAll();
}

async function getVaccineById(rawId) {
  const id = parseVaccineId(rawId);
  const vaccine = await repository.findById(id);
  if (!vaccine) throw new AppError('Vacina nao encontrada.', 404);
  return vaccine;
}

async function createVaccine(body) {
  const data = validatePayload(body);
  try {
    return await repository.create(data);
  } catch (error) {
    return translateDbError(error);
  }
}

async function updateVaccine(rawId, body) {
  const id = parseVaccineId(rawId);
  const data = validatePayload(body);
  try {
    const vaccine = await repository.update(id, data);
    if (!vaccine) throw new AppError('Vacina nao encontrada.', 404);
    return vaccine;
  } catch (error) {
    if (error instanceof AppError) throw error;
    return translateDbError(error);
  }
}

async function deleteVaccine(rawId) {
  const id = parseVaccineId(rawId);
  try {
    const result = await repository.deleteIfUnlinked(id);
    if (result === 'not_found') throw new AppError('Vacina nao encontrada.', 404);
    if (result === 'linked') {
      throw new AppError('Vacina vinculada a uma unidade; remova o vinculo antes de excluir.', 409);
    }
    return { message: 'Vacina excluida com sucesso.' };
  } catch (error) {
    if (error instanceof AppError) throw error;
    return translateDbError(error);
  }
}

module.exports = {
  listVaccines,
  getVaccineById,
  createVaccine,
  updateVaccine,
  deleteVaccine
};
