'use strict';

const express = require('express');
const requireAdmin = require('../middlewares/requireAdmin');
const adminWriteGuard = require('../middlewares/adminWriteGuard');
const controller = require('../controllers/adminVaccinationLinkController');

const router = express.Router();
router.use(requireAdmin);
router.get('/', controller.list);
router.post('/', adminWriteGuard, controller.create);
router.put('/:pointId/:vaccineId', adminWriteGuard, controller.update);
router.delete('/:pointId/:vaccineId', adminWriteGuard, controller.remove);
module.exports = router;
