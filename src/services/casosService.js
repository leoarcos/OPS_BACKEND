const CasosModel = require('../models/casosModel');

const CasosService = {
  getSiguienteId()            { return CasosModel.getSiguienteId(); },
  getHistorial(id_caso)       { return CasosModel.getHistorial(id_caso); },
  getSeguimientos(id_caso)    { return CasosModel.getSeguimientos(id_caso); },
  addSeguimiento(data)        { return CasosModel.addSeguimiento(data); },
  deleteSeguimiento(id)       { return CasosModel.deleteSeguimiento(id); },
  getAll()         { return CasosModel.getAll(); },
  getById(id)      { return CasosModel.getById(id); },
  create(data)     { return CasosModel.create(data); },
  update(id, data) { return CasosModel.update(id, data); },
  delete(id)       { return CasosModel.delete(id); }
};

module.exports = CasosService;
