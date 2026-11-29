'use strict';

const service = require('../services/vaccinationLinkService');

async function list(req, res, next) {
  try { return res.status(200).json({ success: true, data: await service.list() }); }
  catch (error) { return next(error); }
}
async function create(req, res, next) {
  try { return res.status(201).json({ success: true, data: await service.create(req.body) }); }
  catch (error) { return next(error); }
}
async function update(req, res, next) {
  try {
    return res.status(200).json({ success: true,
      data: await service.update(req.params.pointId, req.params.vaccineId, req.body) });
  } catch (error) { return next(error); }
}
async function remove(req, res, next) {
  try {
    return res.status(200).json({ success: true,
      data: await service.remove(req.params.pointId, req.params.vaccineId) });
  } catch (error) { return next(error); }
}
module.exports = { list, create, update, remove };
