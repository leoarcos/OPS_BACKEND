const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const Controller = require('../controllers/casosController');

router.get('/siguiente-id',              authenticateToken, Controller.getSiguienteId);
router.get('/:id/historial',            authenticateToken, Controller.getHistorial);
router.get('/:id/seguimientos',         authenticateToken, Controller.getSeguimientos);
router.post('/:id/seguimientos',        authenticateToken, Controller.addSeguimiento);
router.delete('/:id/seguimientos/:segId', authenticateToken, Controller.deleteSeguimiento);
router.get('/',                         authenticateToken, Controller.getAll);
router.post('/',    authenticateToken, Controller.create);
router.put('/:id',  authenticateToken, Controller.update);
router.delete('/:id', authenticateToken, Controller.remove);
router.get('/:id',  authenticateToken, Controller.getById);

module.exports = router;
