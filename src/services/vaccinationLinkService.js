'use strict';

const AppError = require('../errors/AppError');
const repository = require('../repositories/vaccinationLinkRepository');

function positiveId(value, name) {
  if (!/^[1-9][0-9]*$/.test(String(value ?? ''))) {
    throw new AppError(`${name} deve ser um identificador inteiro positivo.`, 400);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number)) {
    throw new AppError(`${name} esta fora do limite permitido.`, 400);
  }
  return number;
}

function validateMetadata(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Envie os dados em formato JSON.', 400);
  }

  if (typeof body.sourceUrl !== 'string' || body.sourceUrl.trim().length > 500) {
    throw new AppError('Informe um endereco de fonte com ate 500 caracteres.', 400);
  }
  const sourceUrl = body.sourceUrl.trim();
  let parsedUrl;
  try { parsedUrl = new URL(sourceUrl); } catch { /* URL invalida */ }
  if (!parsedUrl || parsedUrl.protocol !== 'https:' || !parsedUrl.hostname || parsedUrl.username || parsedUrl.password) {
    throw new AppError('Use um endereco HTTPS valido para a fonte.', 400);
  }

  if (typeof body.verifiedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.verifiedAt)) {
    throw new AppError('Informe a data de conferencia no formato AAAA-MM-DD.', 400);
  }
  const verifiedAt = body.verifiedAt;
  const date = new Date(`${verifiedAt}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== verifiedAt) {
    throw new AppError('Data de conferencia invalida.', 400);
  }
  if (verifiedAt > new Date().toISOString().slice(0, 10)) {
    throw new AppError('A data de conferencia nao pode estar no futuro.', 400);
  }

  return { sourceUrl, verifiedAt };
}

function translateDbError(error) {
  if (error.code === '23505') throw new AppError('Este vinculo ja foi cadastrado.', 409);
  if (error.code === '23503') throw new AppError('A unidade ou vacina nao existe.', 404);
  if (error.code === '22001' || error.code === '23514') {
    throw new AppError('Fonte ou data fora do formato aceito pelo banco.', 400);
  }
  throw error;
}

async function list() { return repository.findAll(); }

async function create(body) {
  const pointId = positiveId(body?.pointId, 'O ID da unidade');
  const vaccineId = positiveId(body?.vaccineId, 'O ID da vacina');
  const metadata = validateMetadata(body);
  if (!(await repository.pointExists(pointId))) {
    throw new AppError('Unidade nao encontrada.', 404);
  }
  if (!(await repository.vaccineExists(vaccineId))) {
    throw new AppError('Vacina nao encontrada.', 404);
  }
  const existing = await repository.findByPair(pointId, vaccineId);
  if (existing) throw new AppError('Este vinculo ja foi cadastrado.', 409);
  try {
    return await repository.create({ pointId, vaccineId, ...metadata });
  } catch (error) { return translateDbError(error); }
}

async function update(rawPointId, rawVaccineId, body) {
  const pointId = positiveId(rawPointId, 'O ID da unidade');
  const vaccineId = positiveId(rawVaccineId, 'O ID da vacina');
  const metadata = validateMetadata(body);
  try {
    const link = await repository.update(pointId, vaccineId, metadata);
    if (!link) throw new AppError('Vinculo nao encontrado.', 404);
    return link;
  } catch (error) {
    if (error instanceof AppError) throw error;
    return translateDbError(error);
  }
}

async function remove(rawPointId, rawVaccineId) {
  const pointId = positiveId(rawPointId, 'O ID da unidade');
  const vaccineId = positiveId(rawVaccineId, 'O ID da vacina');
  try {
    if (!(await repository.remove(pointId, vaccineId))) {
      throw new AppError('Vinculo nao encontrado.', 404);
    }
    return { message: 'Vinculo removido com sucesso.' };
  } catch (error) {
    if (error instanceof AppError) throw error;
    return translateDbError(error);
  }
}

module.exports = { list, create, update, remove };
