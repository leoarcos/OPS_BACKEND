const express = require('express');
const router = express.Router();
const Controller = require('../controllers/cooperantesController');
const authenticateToken = require('../middleware/authMiddleware');
const { cargarTerritorio } = require('../middleware/territorioMiddleware');

// Public read-only (no auth required for OPS public portal)
router.get('/public/reports', Controller.getReports);
router.get('/public/list', Controller.getAllData);

router.get('/', authenticateToken, Controller.getAllData);
router.get('/getreports', authenticateToken, cargarTerritorio, Controller.getReports);
router.post('/register', authenticateToken, Controller.create);
router.post('/registerreport', authenticateToken, cargarTerritorio, Controller.createReport);
router.put('/edit/:id', authenticateToken, Controller.update);
router.put('/report/:id', authenticateToken, cargarTerritorio, Controller.updateReport);
router.delete('/report/:id', authenticateToken, cargarTerritorio, Controller.deleteReport);
router.delete('/:id', authenticateToken, Controller.deletaData);
router.get('/:id', authenticateToken, Controller.getDataById);

module.exports = router;
