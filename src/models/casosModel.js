const pool = require('../config/db');
const CIE10 = new Map(require('../data/cie10.json').map(d => [d.codigo, d.descripcion]));

// Migración: añade columnas de ubicación en seguimiento si no existen (MySQL ≥ 5.7)
(async () => {
  const cols = [
    "ALTER TABLE seguimiento_casos ADD COLUMN pais         VARCHAR(100)  AFTER descripcion",
    "ALTER TABLE seguimiento_casos ADD COLUMN departamento VARCHAR(255)  AFTER pais",
    "ALTER TABLE seguimiento_casos ADD COLUMN municipio    VARCHAR(255)  AFTER departamento",
  ];
  for (const sql of cols) {
    try { await pool.query(sql); } catch (_) { /* columna ya existe */ }
  }
  // Diagnósticos múltiples por caso (CIE-10)
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS casos_diagnosticos (
        id                 INT AUTO_INCREMENT PRIMARY KEY,
        id_caso            INT NOT NULL,
        codigo             VARCHAR(10)  NOT NULL,
        descripcion        VARCHAR(255),
        tipo               VARCHAR(20)  DEFAULT 'Relacionado',
        clase              VARCHAR(40),
        fecha_diagnostico  DATE NULL,
        observaciones      VARCHAR(500),
        INDEX idx_diag_codigo (codigo),
        FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
      )`);
  } catch (err) { console.error('[casosModel] migración diagnósticos:', err.message); }
})();

/*
══════════════════════════════════════════════════════════════
  SQL — ejecutar en MySQL antes de iniciar el backend
══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS casos (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  num_identificacion    VARCHAR(100),
  tipo_documento        VARCHAR(100),
  edad                  VARCHAR(50),
  genero                VARCHAR(100),
  auto_reconocimiento   VARCHAR(100),
  nivel_educativo       VARCHAR(100),
  ocupacion             VARCHAR(100),
  nacionalidad          VARCHAR(100),
  departamento          VARCHAR(100),
  municipio             VARCHAR(100),
  vereda_barrio         VARCHAR(255),
  telefono              VARCHAR(50),
  afiliacion_salud      VARCHAR(100),
  discapacidad          VARCHAR(100),
  observaciones         TEXT,
  id_institucion        INT,
  id_registra           INT,
  fecha_registro        DATETIME DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS casos_familia (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  id_caso       INT NOT NULL,
  parentesco    VARCHAR(100),
  edad          VARCHAR(50),
  observaciones VARCHAR(255),
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS casos_descripcion (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  id_caso        INT NOT NULL,
  descripcion    TEXT,
  fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS casos_acciones (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  id_caso      INT NOT NULL,
  accion       VARCHAR(255),
  organizacion VARCHAR(255),
  descripcion  TEXT,
  fecha        VARCHAR(50),
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS casos_necesidades_salud (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  id_caso       INT NOT NULL,
  necesidad     VARCHAR(255),
  justificacion TEXT,
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS casos_otras_necesidades (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  id_caso       INT NOT NULL,
  necesidad     VARCHAR(255),
  justificacion TEXT,
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS seguimiento_casos (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  id_caso           INT NOT NULL,
  id_usuario        INT,
  nombre_usuario    VARCHAR(255),
  tipo_seguimiento  VARCHAR(100),
  estado_caso       VARCHAR(100),
  descripcion       TEXT,
  pais              VARCHAR(100),
  departamento      VARCHAR(255),
  municipio         VARCHAR(255),
  fecha_seguimiento DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS historial_casos (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  id_caso          INT NOT NULL,
  id_usuario       INT,
  nombre_usuario   VARCHAR(255),
  fecha_cambio     DATETIME DEFAULT CURRENT_TIMESTAMP,
  datos_anteriores JSON,
  FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

══════════════════════════════════════════════════════════════
*/

// ── helpers ────────────────────────────────────────────────
async function insertRelated(conn, table, id_caso, rows, mapper) {
  for (const row of rows || []) {
    const { cols, vals } = mapper(id_caso, row);
    await conn.query(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, vals);
  }
}

async function deleteRelated(conn, id_caso) {
  const tables = ['casos_familia','casos_descripcion','casos_acciones',
                  'casos_necesidades_salud','casos_otras_necesidades','casos_diagnosticos'];
  for (const t of tables) await conn.query(`DELETE FROM ${t} WHERE id_caso = ?`, [id_caso]);
}

// ── mappers ────────────────────────────────────────────────
const mapFamilia     = (id, r) => ({ cols: ['id_caso','parentesco','edad','observaciones'],     vals: [id, r.parentesco, r.edad, r.observaciones] });
const mapDescripcion = (id, r) => ({ cols: ['id_caso','descripcion'],                           vals: [id, r.descripcion] });
const mapAccion      = (id, r) => ({ cols: ['id_caso','accion','organizacion','descripcion','fecha'], vals: [id, r.accion, r.organizacion, r.descripcion, r.fecha] });
const mapNecSalud    = (id, r) => ({ cols: ['id_caso','necesidad','justificacion'],              vals: [id, r.necesidad, r.justificacion] });
const mapOtraNec     = (id, r) => ({ cols: ['id_caso','necesidad','justificacion'],              vals: [id, r.necesidad, r.justificacion] });
const mapDiagnostico = (id, r) => ({
  cols: ['id_caso','codigo','descripcion','tipo','clase','fecha_diagnostico','observaciones'],
  vals: [id, String(r.codigo || '').trim().toUpperCase(),
         r.descripcion || CIE10.get(String(r.codigo || '').trim().toUpperCase()) || null,
         r.tipo === 'Principal' ? 'Principal' : 'Relacionado', r.clase || null,
         r.fecha_diagnostico ? String(r.fecha_diagnostico).slice(0, 10) : null, r.observaciones || null]
});
// Solo diagnósticos con código
const soloConCodigo = (rows) => (rows || []).filter(r => r && String(r.codigo || '').trim());

// ── model ──────────────────────────────────────────────────
const CasosModel = {

  async getAll() {
    const [rows] = await pool.query(`
      SELECT c.*,
        (SELECT GROUP_CONCAT(necesidad ORDER BY id SEPARATOR ', ')
         FROM casos_necesidades_salud WHERE id_caso = c.id) AS necesidades_salud_lista,
        (SELECT GROUP_CONCAT(necesidad ORDER BY id SEPARATOR ', ')
         FROM casos_otras_necesidades WHERE id_caso = c.id) AS otras_necesidades_lista,
        (SELECT GROUP_CONCAT(codigo ORDER BY tipo = 'Principal' DESC, id SEPARATOR ', ')
         FROM casos_diagnosticos WHERE id_caso = c.id) AS diagnosticos_lista
      FROM casos c
      ORDER BY c.fecha_registro DESC
    `);
    return rows;
  },

  async getById(id) {
    const [[caso]] = await pool.query(`SELECT * FROM casos WHERE id = ?`, [id]);
    if (!caso) return null;
    const [[familia], [descrip], [acciones], [necSalud], [otrasNec], [diagnosticos]] = await Promise.all([
      pool.query(`SELECT * FROM casos_familia             WHERE id_caso = ?`, [id]),
      pool.query(`SELECT * FROM casos_descripcion         WHERE id_caso = ?`, [id]),
      pool.query(`SELECT * FROM casos_acciones            WHERE id_caso = ?`, [id]),
      pool.query(`SELECT * FROM casos_necesidades_salud   WHERE id_caso = ?`, [id]),
      pool.query(`SELECT * FROM casos_otras_necesidades   WHERE id_caso = ?`, [id]),
      pool.query(`SELECT id, codigo, descripcion, tipo, clase,
                         DATE_FORMAT(fecha_diagnostico, '%Y-%m-%d') AS fecha_diagnostico, observaciones
                  FROM casos_diagnosticos WHERE id_caso = ? ORDER BY tipo = 'Principal' DESC, id`, [id]),
    ]);
    return {
      ...caso,
      composicion_familiar:  familia,
      descripcion_caso:      descrip,
      acciones_adelantadas:  acciones,
      necesidades_salud:     necSalud,
      otras_necesidades:     otrasNec,
      diagnosticos:          diagnosticos,
    };
  },

  async create(data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [res] = await conn.query(`
        INSERT INTO casos (
          num_identificacion, tipo_documento, edad, genero, auto_reconocimiento,
          nivel_educativo, ocupacion, nacionalidad, departamento, municipio,
          vereda_barrio, telefono, afiliacion_salud, discapacidad,
          observaciones, id_institucion, id_registra
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `, [
        data.num_identificacion, data.tipo_documento, data.edad, data.genero,
        data.auto_reconocimiento, data.nivel_educativo, data.ocupacion,
        data.nacionalidad, data.departamento, data.municipio,
        data.vereda_barrio, data.telefono, data.afiliacion_salud, data.discapacidad,
        data.observaciones || '', data.id_institucion || null, data.id_registra || null
      ]);

      const id_caso = res.insertId;
      await insertRelated(conn, 'casos_familia',           id_caso, data.composicion_familiar,  mapFamilia);
      await insertRelated(conn, 'casos_descripcion',       id_caso, data.descripcion_caso,      mapDescripcion);
      await insertRelated(conn, 'casos_acciones',          id_caso, data.acciones_adelantadas,  mapAccion);
      await insertRelated(conn, 'casos_necesidades_salud', id_caso, data.necesidades_salud,     mapNecSalud);
      await insertRelated(conn, 'casos_otras_necesidades', id_caso, data.otras_necesidades,     mapOtraNec);
      await insertRelated(conn, 'casos_diagnosticos',      id_caso, soloConCodigo(data.diagnosticos), mapDiagnostico);

      await conn.commit();
      return id_caso;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async update(id, data) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Capturar estado anterior para historial
      const [[casoActual]]   = await conn.query(`SELECT * FROM casos WHERE id = ?`, [id]);
      const [familiaActual]  = await conn.query(`SELECT parentesco,edad,observaciones FROM casos_familia WHERE id_caso = ?`, [id]);
      const [descripActual]  = await conn.query(`SELECT descripcion FROM casos_descripcion WHERE id_caso = ?`, [id]);
      const [accionesActual] = await conn.query(`SELECT accion,organizacion,descripcion,fecha FROM casos_acciones WHERE id_caso = ?`, [id]);
      const [necSaludActual] = await conn.query(`SELECT necesidad,justificacion FROM casos_necesidades_salud WHERE id_caso = ?`, [id]);
      const [otrasNecActual] = await conn.query(`SELECT necesidad,justificacion FROM casos_otras_necesidades WHERE id_caso = ?`, [id]);
      const [diagActual]     = await conn.query(`SELECT codigo,descripcion,tipo,clase,DATE_FORMAT(fecha_diagnostico,'%Y-%m-%d') AS fecha_diagnostico FROM casos_diagnosticos WHERE id_caso = ?`, [id]);

      const datosAnteriores = JSON.stringify({
        caso:                 casoActual,
        composicion_familiar: familiaActual,
        descripcion_caso:     descripActual,
        acciones_adelantadas: accionesActual,
        necesidades_salud:    necSaludActual,
        otras_necesidades:    otrasNecActual,
        diagnosticos:         diagActual
      });

      await conn.query(
        `INSERT INTO historial_casos (id_caso, id_usuario, nombre_usuario, datos_anteriores)
         VALUES (?, ?, ?, ?)`,
        [id, data.id_registra || null, data.nombre_registra || null, datosAnteriores]
      );

      // Actualizar caso principal
      await conn.query(`
        UPDATE casos SET
          num_identificacion=?, tipo_documento=?, edad=?, genero=?, auto_reconocimiento=?,
          nivel_educativo=?, ocupacion=?, nacionalidad=?, departamento=?, municipio=?,
          vereda_barrio=?, telefono=?, afiliacion_salud=?, discapacidad=?, observaciones=?
        WHERE id=?
      `, [
        data.num_identificacion, data.tipo_documento, data.edad, data.genero,
        data.auto_reconocimiento, data.nivel_educativo, data.ocupacion,
        data.nacionalidad, data.departamento, data.municipio,
        data.vereda_barrio, data.telefono, data.afiliacion_salud, data.discapacidad,
        data.observaciones || '', id
      ]);

      // Reemplazar tablas relacionadas
      await deleteRelated(conn, id);
      await insertRelated(conn, 'casos_familia',           id, data.composicion_familiar,  mapFamilia);
      await insertRelated(conn, 'casos_descripcion',       id, data.descripcion_caso,      mapDescripcion);
      await insertRelated(conn, 'casos_acciones',          id, data.acciones_adelantadas,  mapAccion);
      await insertRelated(conn, 'casos_necesidades_salud', id, data.necesidades_salud,     mapNecSalud);
      await insertRelated(conn, 'casos_otras_necesidades', id, data.otras_necesidades,     mapOtraNec);
      await insertRelated(conn, 'casos_diagnosticos',      id, soloConCodigo(data.diagnosticos), mapDiagnostico);

      await conn.commit();
      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async getSeguimientos(id_caso) {
    const [rows] = await pool.query(
      `SELECT id, id_usuario, nombre_usuario, tipo_seguimiento, estado_caso, descripcion,
              pais, departamento, municipio, fecha_seguimiento
       FROM seguimiento_casos
       WHERE id_caso = ?
       ORDER BY fecha_seguimiento DESC`,
      [id_caso]
    );
    return rows;
  },

  async addSeguimiento(data) {
    const [res] = await pool.query(
      `INSERT INTO seguimiento_casos
         (id_caso, id_usuario, nombre_usuario, tipo_seguimiento, estado_caso, descripcion, pais, departamento, municipio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.id_caso, data.id_usuario || null, data.nombre_usuario || null,
       data.tipo_seguimiento, data.estado_caso, data.descripcion,
       data.pais || null, data.departamento || null, data.municipio || null]
    );
    return res.insertId;
  },

  async deleteSeguimiento(id) {
    const [res] = await pool.query(`DELETE FROM seguimiento_casos WHERE id = ?`, [id]);
    return res.affectedRows > 0;
  },

  async getHistorial(id_caso) {
    const [rows] = await pool.query(
      `SELECT id, id_usuario, nombre_usuario, fecha_cambio, datos_anteriores
       FROM historial_casos
       WHERE id_caso = ?
       ORDER BY fecha_cambio DESC`,
      [id_caso]
    );
    return rows.map(r => ({
      ...r,
      datos_anteriores: typeof r.datos_anteriores === 'string'
        ? JSON.parse(r.datos_anteriores)
        : r.datos_anteriores
    }));
  },

  async getSiguienteId() {
    const [[row]] = await pool.query(`SELECT LPAD(COALESCE(MAX(id), 0) + 1, 5, '0') AS siguiente FROM casos`);
    return row.siguiente;
  },

  async delete(id) {
    // ON DELETE CASCADE elimina las tablas relacionadas automáticamente
    const [res] = await pool.query(`DELETE FROM casos WHERE id = ?`, [id]);
    return res.affectedRows > 0;
  }
};

module.exports = CasosModel;
