'use strict';

const path = require('node:path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./docs/swagger');

const cityRoutes = require('./routes/cityRoutes');
const vaccinationRoutes = require('./routes/vaccinationRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminVaccineRoutes = require('./routes/adminVaccineRoutes');
const adminVaccinationLinkRoutes = require('./routes/adminVaccinationLinkRoutes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

dotenv.config({
  path: path.resolve(__dirname, '../.env'),
  quiet: true
});

const app = express();
app.disable('x-powered-by');

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  methods: ['GET']
}));

app.use(express.json({ limit: '16kb' }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Vacina Alagoas - Documentacao API'
}));

app.use('/cities', cityRoutes);
app.use('/vaccination-points', vaccinationRoutes);
app.use('/admin/auth', adminAuthRoutes);

// CRUD de vacinas: todas as rotas exigem login.
app.use('/admin/vaccines', adminVaccineRoutes);
app.use('/admin/vaccination-links', adminVaccinationLinkRoutes);

const publicDirectory = path.resolve(__dirname, '../public');

// A tela de login pode ser exibida sem autenticacao.
// As APIs administrativas sao protegidas no backend.
app.get('/admin', (req, res) => {
  res.set('Cache-Control', 'no-store');
  return res.sendFile(path.join(publicDirectory, 'admin', 'index.html'));
});

app.use(express.static(publicDirectory, {
  index: 'index.html',
  dotfiles: 'ignore'
}));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
