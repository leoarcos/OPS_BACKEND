const express    = require('express');
const router     = express.Router();
const multer     = require('multer');
const path       = require('path');
const eventoController = require('../controllers/eventoController');
const authenticateToken = require('../middleware/authMiddleware');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../documentos/eventos'));
  },
  filename: (req, file, cb) => {
    const ts   = new Date().toISOString().replace(/[:.]/g, '-');
    const ext  = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/\s+/g, '_');
    cb(null, `${ts}_${base}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

router.get('/files',              authenticateToken, eventoController.listEventosFiles);
router.get('/files/:filename',    authenticateToken, eventoController.downloadFile);
router.get('/reportes',           authenticateToken, eventoController.getReportes);
router.post('/upload',            authenticateToken, upload.single('file'), eventoController.uploadEvento);
router.post('/reporte',           authenticateToken, eventoController.guardarReporte);
router.delete('/files/:filename', authenticateToken, eventoController.deleteEvento);

module.exports = router;
