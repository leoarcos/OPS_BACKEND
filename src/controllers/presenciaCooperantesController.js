const service = require('../services/presenciaCooperantesService');
  

async function getAllData(req, res) {
  try {
    const data = await service.getAllData();
    res.json(data);
  } catch (err) {
    console.error('Error list cooperantes:', err);
    res.status(500).json({ error: 'Error al obtener presencia cooperantes' });
  }
}
async function getServices(req, res) {
    console.log('ssss');
  try {
    const data = await service.getServices();
    res.json(data);
  } catch (err) {
    console.error('Error list services:', err);
    res.status(500).json({ error: 'Error al obtener servicios' });
  }
}

async function getDataCooperante(req, res) {
  const id = req.params.id;
  try {
    const user = await service.getDataCooperante(id);
    
    if (!user) return res.status(404).json({ error: 'cooperante no encontrado' });
    res.json(user);
  } catch (err) {
    console.error('Error get cooperante presencia :', err);
    res.status(500).json({ error: 'Error al obtener presencia  cooperante' });
  }
}
async function getDataById(req, res) {
  const id = req.params.id;
  try {
    const user = await service.getDataById(id);
    if (!user) return res.status(404).json({ error: 'cooperante no encontrado' });
    res.json(user);
  } catch (err) {
    console.error('Error get cooperante presencia :', err);
    res.status(500).json({ error: 'Error al obtener presencia  cooperante' });
  }
}

async function update(req, res) {
  console.log('update');
  const id = req.params.id; 
  try {
    const success = await service.update(id, req.body);
    if (!success) return res.status(404).json({ error: 'Cooperante no encontrado' });
    res.json({ message: 'Cooperante presencia  actualizado' });
  } catch (err) {
    console.error('Error updateUser:', err);
    res.status(500).json({ error: 'Error al actualizar presencia  Cooperante' });
  }
}


async function deletaData(req, res) {
  const id = req.params.id;
  try {
    const success = await service.deleteData(id);
    if (!success) return res.status(404).json({ error: 'Cooperante no encontrado' });
    
    res.json({ message: 'Cooperante presencia  eliminado' });
  } catch (err) {
    console.error('Error deleteCooperantepresencia :', err);
    res.status(500).json({ error: 'Error al eliminar presencia  cooperante' });
  }
}
async function create(req, res) {
  const { 
      id_cooperante,
      projectName,
      isRunning,
      countryPresence,
      
    // Datos Colombia
      repColombia,
      addressColombia,
      deptColombia,
      muniColombia,
      servicesColombia,

      // Población
      popTypeColombia,           // Institucional o Comunitaria
      popInstColombia,           // Población institucional
      popCategoryColombia,       // Migrante, retornado, etc.
      popCommDetailColombia,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeColombia,          // Directa o Red
      netTypeColombia,           // Público o Privada
      netDetailColombia,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateColombia,
      endDateColombia, 

      // Datos Ecuador
      repEcuador,
      addressEcuador,
      deptEcuador,
      muniEcuador,
      servicesEcuador,

      // Población
      popTypeEcuador,           // Institucional o Comunitaria
      popInstEcuador,           // Población institucional
      popCategoryEcuador,       // Migrante, retornado, etc.
      popCommDetailEcuador,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeEcuador,          // Directa o Red
      netTypeEcuador,           // Público o Privada
      netDetailEcuador,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateEcuador,
      endDateEcuador, 

      // Datos Venezuela
      repVenezuela,
      addressVenezuela,
      deptVenezuela,
      muniVenezuela,
      servicesVenezuela,

      // Población
      popTypeVenezuela,           // Institucional o Comunitaria
      popInstVenezuela,           // Población institucional
      popCategoryVenezuela,       // Migrante, retornado, etc.
      popCommDetailVenezuela,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeVenezuela,          // Directa o Red
      netTypeVenezuela,           // Público o Privada
      netDetailVenezuela,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateVenezuela,
      endDateVenezuela } = req.body;
    console.log(req);
  try {
     
    const newData = await service.create({
      
      id_cooperante,
      projectName,
      isRunning,
      countryPresence,
      
    // Datos Colombia
      repColombia,
      addressColombia,
      deptColombia,
      muniColombia,
      servicesColombia,

      // Población
      popTypeColombia,           // Institucional o Comunitaria
      popInstColombia,           // Población institucional
      popCategoryColombia,       // Migrante, retornado, etc.
      popCommDetailColombia,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeColombia,          // Directa o Red
      netTypeColombia,           // Público o Privada
      netDetailColombia,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateColombia,
      endDateColombia, 

      // Datos Ecuador
      repEcuador,
      addressEcuador,
      deptEcuador,
      muniEcuador,
      servicesEcuador,

      // Población
      popTypeEcuador,           // Institucional o Comunitaria
      popInstEcuador,           // Población institucional
      popCategoryEcuador,       // Migrante, retornado, etc.
      popCommDetailEcuador,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeEcuador,          // Directa o Red
      netTypeEcuador,           // Público o Privada
      netDetailEcuador,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateEcuador,
      endDateEcuador, 

      // Datos Venezuela
      repVenezuela,
      addressVenezuela,
      deptVenezuela,
      muniVenezuela,
      servicesVenezuela,

      // Población
      popTypeVenezuela,           // Institucional o Comunitaria
      popInstVenezuela,           // Población institucional
      popCategoryVenezuela,       // Migrante, retornado, etc.
      popCommDetailVenezuela,     // Gestante, NNA, etc.

      // Ejecución y Red
      execTypeVenezuela,          // Directa o Red
      netTypeVenezuela,           // Público o Privada
      netDetailVenezuela,         // ESES o IPS

      // Fechas y contacto (basado en tu snippet original)
      startDateVenezuela,
      endDateVenezuela
    });
    res.status(201).json(newData);
  } catch (err) {
    console.error('Error en register:', err);
    res.status(500).json({ error: 'Error al registrar presencia   cooperante',  response: err.message });
  }
}

 
module.exports = {
  getAllData,
  getDataById,
  update,
  deletaData,
  create, 
  getDataCooperante,
  getServices
};
