const express = require('express');
const router = express.Router();
const Controller = require('../controllers/cooperantesController');
const authenticateToken = require('../middleware/authMiddleware');

router.get('/', authenticateToken, Controller.getAllData);
router.get('/getreports', authenticateToken, Controller.getReports);
router.post('/register', authenticateToken, Controller.create);
router.post('/registerreport', authenticateToken, Controller.createReport);
router.put('/edit/:id', authenticateToken, Controller.update);
router.put('/report/:id', authenticateToken, Controller.updateReport);
router.delete('/report/:id', authenticateToken, Controller.deleteReport);
router.delete('/:id', authenticateToken, Controller.deletaData);
router.get('/:id', authenticateToken, Controller.getDataById);

module.exports = router;
