'use strict';

const service = require('../services/vaccineService');

async function list(req, res, next) {
  try {
    const vaccines = await service.listVaccines();
    return res.status(200).json({ success: true, data: vaccines });
  } catch (error) { return next(error); }
}

async function getById(req, res, next) {
  try {
    const vaccine = await service.getVaccineById(req.params.id);
    return res.status(200).json({ success: true, data: vaccine });
  } catch (error) { return next(error); }
}

async function create(req, res, next) {
  try {
    const vaccine = await service.createVaccine(req.body);
    return res.status(201).json({ success: true, data: vaccine });
  } catch (error) { return next(error); }
}

async function update(req, res, next) {
  try {
    const vaccine = await service.updateVaccine(req.params.id, req.body);
    return res.status(200).json({ success: true, data: vaccine });
  } catch (error) { return next(error); }
}

async function remove(req, res, next) {
  try {
    const result = await service.deleteVaccine(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) { return next(error); }
}

module.exports = { list, getById, create, update, remove };
