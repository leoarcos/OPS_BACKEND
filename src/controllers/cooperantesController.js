const cooperantesService = require('../services/cooperantesService');
const pool = require('../config/db');
const { reporteEnTerritorio, FUERA } = require('../middleware/territorioMiddleware');

// Verifica que el reporte :id exista y esté en el territorio del usuario
async function validarReporte(req, res) {
  if (!req.territorio) return true;
  const [[r]] = await pool.query('SELECT pais, dpto, mnpo FROM reporte_cooperantes WHERE id = ?', [req.params.id]);
  if (!r) { res.status(404).json({ error: 'Reporte no encontrado' }); return false; }
  if (!reporteEnTerritorio(req.territorio, r)) { res.status(403).json(FUERA); return false; }
  return true;
}
  

async function getAllData(req, res) {
  try {
    const data = await cooperantesService.getAllData();
    res.json(data);
  } catch (err) {
    console.error('Error list cooperantes:', err);
    res.status(500).json({ error: 'Error al obtener cooperantes' });
  }
}

async function getDataById(req, res) {
  const id = req.params.id;
  try {
    const user = await cooperantesService.getDataById(id);
    if (!user) return res.status(404).json({ error: 'cooperante no encontrado' });
    res.json(user);
  } catch (err) {
    console.error('Error get cooperante:', err);
    res.status(500).json({ error: 'Error al obtener cooperante' });
  }
}

async function update(req, res) {
  console.log('update');
  const id = req.params.id;
  console.log(req.params);
  try {
    const success = await cooperantesService.update(id, req.body);
    if (!success) return res.status(404).json({ error: 'Cooperante no encontrado' });
    res.json({ message: 'Cooperante actualizado' });
  } catch (err) {
    console.error('Error updateUser:', err);
    res.status(500).json({ error: 'Error al actualizar Cooperante' });
  }
}


async function deletaData(req, res) {
  const id = req.params.id;
  try {
    const success = await cooperantesService.deleteData(id);
    if (!success) return res.status(404).json({ error: 'Cooperante no encontrado' });
    
    res.json({ message: 'Cooperante eliminado' });
  } catch (err) {
    console.error('Error deleteCooperante:', err);
    res.status(500).json({ error: 'Error al eliminar cooperante' });
  }
}
async function create(req, res) {
  const { names, email_contact, phone_contact, address, name_representative, img  } = req.body;

  try {
     
    const newData = await cooperantesService.create({
      names,
      email_contact,
      phone_contact,
      address,
      name_representative,
      img
    });
    res.status(201).json(newData);
  } catch (err) {
    console.error('Error en register:', err);
    res.status(500).json({ error: 'Error al registrar cooperante',  response: err.message });
  }
}

 
async function getReports(req, res) {
  try {
    const data = await cooperantesService.getReports();
    // req.territorio solo existe en la ruta autenticada; la ruta pública devuelve todo
    res.json(req.territorio ? data.filter(r => reporteEnTerritorio(req.territorio, r)) : data);
  } catch (err) {
    console.error('Error list reports:', err);
    res.status(500).json({ error: 'Error al obtener reportes' });
  }
}

async function createReport(req, res) {
  try {
    if (!reporteEnTerritorio(req.territorio, req.body)) return res.status(403).json(FUERA);
    const result = await cooperantesService.createReport(req.body);
    res.status(201).json(result);
  } catch (err) {
    console.error('Error en registerreport:', err);
    res.status(500).json({ error: 'Error al registrar reporte', response: err.message });
  }
}

async function updateReport(req, res) {
  try {
    if (!(await validarReporte(req, res))) return;
    if (!reporteEnTerritorio(req.territorio, req.body)) return res.status(403).json(FUERA);
    const success = await cooperantesService.updateReport(req.params.id, req.body);
    if (!success) return res.status(404).json({ error: 'Reporte no encontrado' });
    res.json({ message: 'Reporte actualizado' });
  } catch (err) {
    console.error('Error updateReport:', err);
    res.status(500).json({ error: 'Error al actualizar reporte', response: err.message });
  }
}

async function deleteReport(req, res) {
  try {
    if (!(await validarReporte(req, res))) return;
    const success = await cooperantesService.deleteReport(req.params.id);
    if (!success) return res.status(404).json({ error: 'Reporte no encontrado' });
    res.json({ message: 'Reporte eliminado' });
  } catch (err) {
    console.error('Error deleteReport:', err);
    res.status(500).json({ error: 'Error al eliminar reporte', response: err.message });
  }
}

module.exports = {
  getAllData,
  getDataById,
  update,
  deletaData,
  create,
  getReports,
  createReport,
  updateReport,
  deleteReport,
};
