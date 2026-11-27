const pool = require('../config/db');

// =========================
// MODELO: presencia_cooperantes
// =========================

const PresenciaCooperanteModel = {
  
  getAll() {
    return pool.query('SELECT * FROM presencia_cooperantes ORDER BY id DESC');
  },
  getServices() {
     
    return pool.query('SELECT * FROM servicios ');
  },

  getDataCooperante(id) {
    return pool.query('SELECT * FROM presencia_cooperantes WHERE id_cooperante = ?', [parseInt(id)]);
  },

  getById(id) {
    return pool.query('SELECT * FROM presencia_cooperantes WHERE id = ?', [id]);
  },

  create(data) {
    const { id_cooperante,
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
      endDateVenezuela } = data;
    return pool.query(
      'INSERT INTO presencia_cooperantes ( id_cooperante, projectName, isRunning, countryPresence, repColombia, addressColombia, deptColombia, muniColombia, servicesColombia, popTypeColombia, popInstColombia, popCategoryColombia, popCommDetailColombia, execTypeColombia, netTypeColombia, netDetailColombia, startDateColombia, endDateColombia, repEcuador, addressEcuador, deptEcuador, muniEcuador, servicesEcuador, popTypeEcuador, popInstEcuador, popCategoryEcuador, popCommDetailEcuador, execTypeEcuador, netTypeEcuador, netDetailEcuador, startDateEcuador, endDateEcuador, repVenezuela, addressVenezuela, deptVenezuela, muniVenezuela, servicesVenezuela, popTypeVenezuela, popInstVenezuela, popCategoryVenezuela, popCommDetailVenezuela, execTypeVenezuela, netTypeVenezuela, netDetailVenezuela, startDateVenezuela, endDateVenezuela) VALUES (?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?)',
      [id_cooperante, projectName, isRunning, JSON.stringify(countryPresence), repColombia, addressColombia, deptColombia, JSON.stringify(muniColombia), JSON.stringify(servicesColombia), JSON.stringify(popTypeColombia), popInstColombia, JSON.stringify(popCategoryColombia), JSON.stringify(popCommDetailColombia), JSON.stringify(execTypeColombia), JSON.stringify(netTypeColombia), JSON.stringify(netDetailColombia), startDateColombia, endDateColombia, repEcuador, addressEcuador, deptEcuador, JSON.stringify(muniEcuador), JSON.stringify(servicesEcuador), JSON.stringify(popTypeEcuador), popInstEcuador, JSON.stringify(popCategoryEcuador), JSON.stringify(popCommDetailEcuador), JSON.stringify(execTypeEcuador), JSON.stringify(netTypeEcuador), JSON.stringify(netDetailEcuador), startDateEcuador, endDateEcuador, repVenezuela, addressVenezuela, deptVenezuela, JSON.stringify(muniVenezuela), JSON.stringify(servicesVenezuela), JSON.stringify(popTypeVenezuela), popInstVenezuela, JSON.stringify(popCategoryVenezuela), JSON.stringify(popCommDetailVenezuela), JSON.stringify(execTypeVenezuela), JSON.stringify(netTypeVenezuela), JSON.stringify(netDetailVenezuela), startDateVenezuela, endDateVenezuela]
    );
  },

  update(id, data) {
    const { id_cooperante, projectName, isRunning, countryPresence, repColombia, addressColombia, deptColombia, muniColombia, servicesColombia, popTypeColombia, popInstColombia, popCategoryColombia, popCommDetailColombia, execTypeColombia, netTypeColombia, netDetailColombia, startDateColombia, endDateColombia, repEcuador, addressEcuador, deptEcuador, muniEcuador, servicesEcuador, popTypeEcuador, popInstEcuador, popCategoryEcuador, popCommDetailEcuador, execTypeEcuador, netTypeEcuador, netDetailEcuador, startDateEcuador, endDateEcuador, repVenezuela, addressVenezuela, deptVenezuela, muniVenezuela, servicesVenezuela, popTypeVenezuela, popInstVenezuela, popCategoryVenezuela, popCommDetailVenezuela, execTypeVenezuela, netTypeVenezuela, netDetailVenezuela, startDateVenezuela, endDateVenezuela } = data;
    return pool.query(
      'UPDATE presencia_cooperantes SET id_cooperante = ?, projectName = ?, isRunning = ?, countryPresence = ?, repColombia = ?, addressColombia = ?, deptColombia = ?, muniColombia = ?, servicesColombia = ?, popTypeColombia = ?, popInstColombia = ?, popCategoryColombia = ?, popCommDetailColombia = ?, execTypeColombia = ?, netTypeColombia = ?, netDetailColombia = ?, startDateColombia = ?, endDateColombia = ?, repEcuador = ?, addressEcuador = ?, deptEcuador = ?, muniEcuador = ?, servicesEcuador = ?, popTypeEcuador = ?, popInstEcuador = ?, popCategoryEcuador = ?, popCommDetailEcuador = ?, execTypeEcuador = ?, netTypeEcuador = ?, netDetailEcuador = ?, startDateEcuador = ?, endDateEcuador = ?, repVenezuela = ?, addressVenezuela = ?, deptVenezuela = ?, muniVenezuela = ?, servicesVenezuela = ?, popTypeVenezuela = ?, popInstVenezuela = ?, popCategoryVenezuela = ?, popCommDetailVenezuela = ?, execTypeVenezuela = ?, netTypeVenezuela = ?, netDetailVenezuela = ?, startDateVenezuela = ?, endDateVenezuela = ? WHERE id = ?',
      [id_cooperante, projectName, isRunning, JSON.stringify(countryPresence), repColombia, addressColombia, deptColombia, JSON.stringify(muniColombia), JSON.stringify(servicesColombia), JSON.stringify(popTypeColombia), popInstColombia, JSON.stringify(popCategoryColombia), JSON.stringify(popCommDetailColombia), JSON.stringify(execTypeColombia), JSON.stringify(netTypeColombia), JSON.stringify(netDetailColombia), startDateColombia, endDateColombia, repEcuador, addressEcuador, deptEcuador, JSON.stringify(muniEcuador), JSON.stringify(servicesEcuador), JSON.stringify(popTypeEcuador), popInstEcuador, JSON.stringify(popCategoryEcuador), JSON.stringify(popCommDetailEcuador), JSON.stringify(execTypeEcuador), JSON.stringify(netTypeEcuador), JSON.stringify(netDetailEcuador), startDateEcuador, endDateEcuador, repVenezuela, addressVenezuela, deptVenezuela, JSON.stringify(muniVenezuela), JSON.stringify(servicesVenezuela), JSON.stringify(popTypeVenezuela), popInstVenezuela, JSON.stringify(popCategoryVenezuela), JSON.stringify(popCommDetailVenezuela), JSON.stringify(execTypeVenezuela), JSON.stringify(netTypeVenezuela), JSON.stringify(netDetailVenezuela), startDateVenezuela, endDateVenezuela, id]
    );
  },


  delete(id) {
    return pool.query('DELETE FROM presencia_cooperantes WHERE id = ?', [id]);
  }

};

module.exports = PresenciaCooperanteModel;
