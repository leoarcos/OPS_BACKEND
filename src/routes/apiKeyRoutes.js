const express = require('express');
const router  = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const requireAdmin      = require('../middleware/adminMiddleware');
const ApiKeyModel       = require('../models/apiKeyModel');
const pool              = require('../config/db');

// Administración de API Keys — solo administradores del panel
router.use(authenticateToken, requireAdmin);

router.get('/', async (req, res) => {
  try {
    res.json(await ApiKeyModel.getAll());
  } catch (err) {
    res.status(500).json({ error: 'Error al listar API Keys', response: err.message });
  }
});

// Bitácora de consultas realizadas con API Key (?id_api_key=&limit=)
router.get('/log', async (req, res) => {
  try {
    res.json(await ApiKeyModel.getLog({ id_api_key: req.query.id_api_key, limit: req.query.limit }));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener la bitácora', response: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { nombre, id_cooperante, permisos, fecha_expira } = req.body;
    if (!nombre || !String(nombre).trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });
    const [[user]] = await pool.query('SELECT id, names FROM users WHERE id = ?', [req.user.id]);
    const created = await ApiKeyModel.create({
      nombre: String(nombre).trim(), id_cooperante, permisos, fecha_expira,
      id_usuario: user?.id, nombre_usuario: user?.names
    });
    // La clave en texto plano solo se entrega en esta respuesta
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Error al crear API Key', response: err.message });
  }
});

router.patch('/:id/estado', async (req, res) => {
  try {
    const ok = await ApiKeyModel.setActivo(req.params.id, !!req.body.activo);
    if (!ok) return res.status(404).json({ error: 'API Key no encontrada' });
    res.json({ message: 'Estado actualizado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar API Key', response: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await ApiKeyModel.delete(req.params.id);
    if (!ok) return res.status(404).json({ error: 'API Key no encontrada' });
    res.json({ message: 'API Key eliminada' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar API Key', response: err.message });
  }
});

module.exports = router;
