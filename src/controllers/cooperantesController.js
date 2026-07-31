const cooperantesService = require('../services/cooperantesService');
  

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
    res.json(data);
  } catch (err) {
    console.error('Error list reports:', err);
    res.status(500).json({ error: 'Error al obtener reportes' });
  }
}

async function createReport(req, res) {
  try {
    const result = await cooperantesService.createReport(req.body);
    res.status(201).json(result);
  } catch (err) {
    console.error('Error en registerreport:', err);
    res.status(500).json({ error: 'Error al registrar reporte', response: err.message });
  }
}

async function updateReport(req, res) {
  try {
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
