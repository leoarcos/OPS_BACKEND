const pool = require('../config/db');

// =========================
// MODELO: Cooperantes
// =========================

const CooperanteModel = {
  
  getAll() {
    return pool.query('SELECT * FROM cooperantes ORDER BY id DESC');
  },

  getById(id) {
    return pool.query('SELECT * FROM cooperantes WHERE id = ?', [id]);
  },

  create(data) {
    const { names, email_contact, phone_contact, img, address, name_representative } = data;
    return pool.query(
      'INSERT INTO cooperantes (names, email_contact, phone_contact, img, address, name_representative) VALUES (?, ?, ?, ?, ?, ?)',
      [names, email_contact, phone_contact, img, address, name_representative]
    );
  },

  update(id, data) {
    const { names, email_contact, phone_contact, img, address, name_representative } = data;
    return pool.query(
      'UPDATE cooperantes SET names = ?, email_contact = ?, phone_contact = ?, img = ?, address = ?, name_representative = ? WHERE id = ?',
      [names, email_contact, phone_contact, img, address, name_representative, id]
    );
  },

  delete(id) {
    return pool.query('DELETE FROM cooperantes WHERE id = ?', [id]);
  },

  /*
    CREATE TABLE IF NOT EXISTS reportes_cooperantes (
      id               INT AUTO_INCREMENT PRIMARY KEY,
      id_cooperante    INT,
      pais             VARCHAR(100),
      dpto             VARCHAR(100),
      mnpo             VARCHAR(100),
      componente       VARCHAR(255),
      subcomponente    VARCHAR(255),
      semana_epidemiologica INT,
      ano              INT,
      pi_f             INT DEFAULT 0,
      pi_m             INT DEFAULT 0,
      i_f              INT DEFAULT 0,
      i_m              INT DEFAULT 0,
      adl_f            INT DEFAULT 0,
      adl_m            INT DEFAULT 0,
      adt_f            INT DEFAULT 0,
      adt_m            INT DEFAULT 0,
      adtm_f           INT DEFAULT 0,
      adtm_m           INT DEFAULT 0,
      created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  */
  getReports() {
    return pool.query(`
      SELECT r.*, c.names AS cooperante_nombre
      FROM reporte_cooperantes r
      LEFT JOIN cooperantes c ON r.id_cooperante = c.id
      ORDER BY r.id ASC
    `);
  },

  updateReport(id, data) {
    const n = (v) => parseInt(v) || 0;
    return pool.query(
      `UPDATE reporte_cooperantes SET
        pais=?, dpto=?, mnpo=?, componente=?, subcomponente=?,
        semana_epidemiologica=?, ano=?,
        pi_f=?, pi_m=?, i_f=?, i_m=?, adl_f=?, adl_m=?,
        adt_f=?, adt_m=?, adtm_f=?, adtm_m=?
      WHERE id=?`,
      [data.pais, data.dpto, data.mnpo, data.componente, data.subcomponente,
       n(data.semana_epidemiologica), data.ano,
       n(data.pi_f), n(data.pi_m), n(data.i_f), n(data.i_m),
       n(data.adl_f), n(data.adl_m), n(data.adt_f), n(data.adt_m),
       n(data.adtm_f), n(data.adtm_m), id]
    );
  },

  deleteReport(id) {
    return pool.query('DELETE FROM reporte_cooperantes WHERE id = ?', [id]);
  },

  createReport(data) {
    const n = (v) => parseInt(v) || 0;
    return pool.query(
      `INSERT INTO reporte_cooperantes
        (id_cooperante, pais, dpto, mnpo, componente, subcomponente,
         semana_epidemiologica, ano,
         pi_f, pi_m, i_f, i_m, adl_f, adl_m, adt_f, adt_m, adtm_f, adtm_m)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [n(data.id_cooperante), data.pais, data.dpto, data.mnpo,
       data.componente, data.subcomponente,
       n(data.semana_epidemiologica), data.ano,
       n(data.pi_f), n(data.pi_m), n(data.i_f), n(data.i_m),
       n(data.adl_f), n(data.adl_m), n(data.adt_f), n(data.adt_m),
       n(data.adtm_f), n(data.adtm_m)]
    );
  }

};

module.exports = CooperanteModel;
