const express = require('express');
const router  = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const cie10 = require('../data/cie10.json');

// Búsqueda en el catálogo CIE-10 de referencia (por código o descripción)
function buscarCie10(q, limit = 50) {
  const term = String(q || '').trim().toLowerCase();
  if (!term) return cie10.slice(0, limit);
  return cie10
    .filter(d => d.codigo.toLowerCase().startsWith(term) || d.descripcion.toLowerCase().includes(term))
    .slice(0, limit);
}

router.get('/cie10', authenticateToken, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 500, 500);
  res.json(buscarCie10(req.query.q, limit));
});

module.exports = router;
module.exports.buscarCie10 = buscarCie10;
