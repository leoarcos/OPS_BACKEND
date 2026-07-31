const CooperanteModel = require('../models/cooperantesModel');

// =========================
// SERVICE: Cooperantes
// =========================

async function getAllData() {
  const [rows] = await CooperanteModel.getAll();
  return rows;
}

async function getDataById(id) {
  const [rows] = await CooperanteModel.getById(id);
  return rows[0];
}

async function create(data) {
  const [result] = await CooperanteModel.create(data);
  
  return {
    id: result.insertId,
    ...data
  };
}

async function update(id, data) {
  const [result] = await CooperanteModel.update(id, data);
  return result.affectedRows > 0;
}

async function deleteData(id) {
  const [result] = await CooperanteModel.delete(id);
  return result.affectedRows > 0;
}

async function getReports() {
  const [rows] = await CooperanteModel.getReports();
  return rows;
}

async function createReport(data) {
  const [result] = await CooperanteModel.createReport(data);
  return { id: result.insertId };
}

async function updateReport(id, data) {
  const [result] = await CooperanteModel.updateReport(id, data);
  return result.affectedRows > 0;
}

async function deleteReport(id) {
  const [result] = await CooperanteModel.deleteReport(id);
  return result.affectedRows > 0;
}

module.exports = {
  getAllData,
  getDataById,
  create,
  update,
  deleteData,
  getReports,
  createReport,
  updateReport,
  deleteReport
};
