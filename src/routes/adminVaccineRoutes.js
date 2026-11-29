'use strict';

const express = require('express');
const controller = require('../controllers/adminVaccineController');
const requireAdmin = require('../middlewares/requireAdmin');
const adminWriteGuard = require('../middlewares/adminWriteGuard');

const router = express.Router();

// Toda leitura e alteracao depende de sessao administrativa valida.
router.use(requireAdmin);

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', adminWriteGuard, controller.create);
router.put('/:id', adminWriteGuard, controller.update);
router.delete('/:id', adminWriteGuard, controller.remove);

module.exports = router;
