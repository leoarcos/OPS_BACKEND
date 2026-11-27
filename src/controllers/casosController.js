const CasosService = require('../services/casosService');
const pool = require('../config/db');
const { casoEnTerritorio, FUERA } = require('../middleware/territorioMiddleware');

// Verifica que el caso :id exista y esté en el territorio del usuario; si no, responde y devuelve false.
async function validarCaso(req, res) {
  const [[caso]] = await pool.query(
    'SELECT nacionalidad, departamento, municipio FROM casos WHERE id = ?', [req.params.id]);
  if (!caso) { res.status(404).json({ error: 'Caso no encontrado' }); return false; }
  if (!casoEnTerritorio(req.territorio, caso)) { res.status(403).json(FUERA); return false; }
  return true;
}

async function getSiguienteId(req, res) {
  try {
    const siguiente = await CasosService.getSiguienteId();
    res.json({ siguiente });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener siguiente ID', response: err.message });
  }
}

async function getSeguimientos(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const data = await CasosService.getSeguimientos(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener seguimientos', response: err.message });
  }
}

async function addSeguimiento(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const id = await CasosService.addSeguimiento({ ...req.body, id_caso: req.params.id });
    res.status(201).json({ message: 'Seguimiento registrado', id });
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar seguimiento', response: err.message });
  }
}

async function deleteSeguimiento(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const [[seg]] = await pool.query('SELECT id FROM seguimiento_casos WHERE id = ? AND id_caso = ?', [req.params.segId, req.params.id]);
    if (!seg) return res.status(404).json({ error: 'Seguimiento no encontrado' });
    const ok = await CasosService.deleteSeguimiento(req.params.segId);
    if (!ok) return res.status(404).json({ error: 'Seguimiento no encontrado' });
    res.json({ message: 'Seguimiento eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar seguimiento', response: err.message });
  }
}

async function getHistorial(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const data = await CasosService.getHistorial(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener historial', response: err.message });
  }
}

async function getAll(req, res) {
  try {
    const data = await CasosService.getAll();
    res.json(data.filter(c => casoEnTerritorio(req.territorio, c)));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener casos', response: err.message });
  }
}

async function getById(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const data = await CasosService.getById(req.params.id);
    if (!data) return res.status(404).json({ error: 'Caso no encontrado' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener caso', response: err.message });
  }
}

async function create(req, res) {
  try {
    if (!casoEnTerritorio(req.territorio, req.body)) return res.status(403).json(FUERA);
    const id = await CasosService.create(req.body);
    res.status(201).json({ message: 'Caso registrado', id });
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar caso', response: err.message });
  }
}

async function update(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    if (!casoEnTerritorio(req.territorio, req.body)) return res.status(403).json(FUERA);
    const ok = await CasosService.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Caso no encontrado' });
    res.json({ message: 'Caso actualizado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar caso', response: err.message });
  }
}

async function remove(req, res) {
  try {
    if (!(await validarCaso(req, res))) return;
    const ok = await CasosService.delete(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Caso no encontrado' });
    res.json({ message: 'Caso eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar caso', response: err.message });
  }
}

module.exports = { getSiguienteId, getHistorial, getSeguimientos, addSeguimiento, deleteSeguimiento, getAll, getById, create, update, remove };
