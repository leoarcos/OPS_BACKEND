const pool = require('../config/db');

// Requiere authenticateToken antes. Verifica en BD que el usuario sea Administrador activo.
async function requireAdmin(req, res, next) {
  try {
    const [[user]] = await pool.query('SELECT rol, state FROM users WHERE id = ?', [req.user?.id]);
    if (!user || String(user.state) !== '1' || user.rol !== 'Administrador') {
      return res.status(403).json({ error: 'Solo los administradores pueden realizar esta acción' });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: 'Error verificando permisos' });
  }
}

module.exports = requireAdmin;
