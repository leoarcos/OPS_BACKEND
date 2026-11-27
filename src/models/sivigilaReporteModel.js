const pool = require('../config/db');

// Columnas estadísticas comunes a semanas y geografía
const STAT_COLS = [
  'total','total_colombia','total_venezuela',
  'total_masculino','total_femenino','total_cabecera','total_rural','total_centro_poblado',
  'total_subsidiado','total_contributivo','total_no_asegurado','total_excepcion',
  'total_primera_infancia','total_infancia','total_adolescencia','total_juventud','total_adultez','total_vejez'
];

// Migración: desglose geográfico (residencia) por semana del reporte
(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sivigila_reportes_geo (
        id            BIGINT AUTO_INCREMENT PRIMARY KEY,
        id_reporte    INT NOT NULL,
        semana        TINYINT NOT NULL DEFAULT 0,
        pais          VARCHAR(60),
        cod_dpto      VARCHAR(5),
        departamento  VARCHAR(120),
        cod_mun       VARCHAR(10),
        municipio     VARCHAR(150),
        lat           DECIMAL(9,6) NULL,
        lon           DECIMAL(9,6) NULL,
        ${STAT_COLS.map(c => `${c} INT NOT NULL DEFAULT 0`).join(', ')},
        INDEX idx_geo_rep (id_reporte),
        INDEX idx_geo_dpto_mun (cod_dpto, cod_mun),
        FOREIGN KEY (id_reporte) REFERENCES sivigila_reportes(id) ON DELETE CASCADE
      )`);
  } catch (err) { console.error('[sivigilaReporteModel] migración geo:', err.message); }
})();

const SivigilaReporteModel = {

  create(data) {
    const {
      id_cooperante, cod_evento, evento, semana_inicial, semana_final, anio, filename, id_usuario, nombre_usuario,
      total_registros, total_colombia, total_venezuela, total_masculino, total_femenino,
      total_cabecera, total_rural, total_centro_poblado,
      total_subsidiado, total_contributivo, total_no_asegurado, total_excepcion,
      total_primera_infancia, total_infancia, total_adolescencia, total_juventud, total_adultez, total_vejez
    } = data;
    return pool.query(
      `INSERT INTO sivigila_reportes
         (id_cooperante, cod_evento, evento, semana_inicial, semana_final, anio, filename, id_usuario, nombre_usuario,
          total_registros, total_colombia, total_venezuela, total_masculino, total_femenino,
          total_cabecera, total_rural, total_centro_poblado,
          total_subsidiado, total_contributivo, total_no_asegurado, total_excepcion,
          total_primera_infancia, total_infancia, total_adolescencia, total_juventud, total_adultez, total_vejez)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id_cooperante, cod_evento || null, evento, semana_inicial, semana_final, anio, filename, id_usuario, nombre_usuario,
        total_registros||0, total_colombia||0, total_venezuela||0, total_masculino||0, total_femenino||0,
        total_cabecera||0, total_rural||0, total_centro_poblado||0,
        total_subsidiado||0, total_contributivo||0, total_no_asegurado||0, total_excepcion||0,
        total_primera_infancia||0, total_infancia||0, total_adolescencia||0, total_juventud||0, total_adultez||0, total_vejez||0
      ]
    );
  },

  createSemanas(idReporte, semanas) {
    if (!semanas || !semanas.length) return Promise.resolve();
    const cols = [
      'id_reporte','semana','total','total_colombia','total_venezuela',
      'total_masculino','total_femenino','total_cabecera','total_rural','total_centro_poblado',
      'total_subsidiado','total_contributivo','total_no_asegurado','total_excepcion',
      'total_primera_infancia','total_infancia','total_adolescencia','total_juventud','total_adultez','total_vejez'
    ];
    const values = semanas.map(s => [
      idReporte, s.semana,
      s.total||0, s.total_colombia||0, s.total_venezuela||0,
      s.total_masculino||0, s.total_femenino||0,
      s.total_cabecera||0, s.total_rural||0, s.total_centro_poblado||0,
      s.total_subsidiado||0, s.total_contributivo||0, s.total_no_asegurado||0, s.total_excepcion||0,
      s.total_primera_infancia||0, s.total_infancia||0, s.total_adolescencia||0,
      s.total_juventud||0, s.total_adultez||0, s.total_vejez||0
    ]);
    const placeholders = values.map(() => `(${cols.map(()=>'?').join(',')})`).join(',');
    return pool.query(
      `INSERT INTO sivigila_reportes_semanas (${cols.join(',')}) VALUES ${placeholders}`,
      values.flat()
    );
  },

  createGeo(idReporte, geo) {
    if (!geo || !geo.length) return Promise.resolve();
    const cols = ['id_reporte','semana','pais','cod_dpto','departamento','cod_mun','municipio','lat','lon', ...STAT_COLS];
    const values = geo.map(g => [
      idReporte, Number(g.semana) || 0, g.pais || null,
      g.cod_dpto || null, g.departamento || null, g.cod_mun || null, g.municipio || null,
      g.lat ?? null, g.lon ?? null,
      ...STAT_COLS.map(c => Number(g[c]) || 0)
    ]);
    const placeholders = values.map(() => `(${cols.map(()=>'?').join(',')})`).join(',');
    return pool.query(
      `INSERT INTO sivigila_reportes_geo (${cols.join(',')}) VALUES ${placeholders}`,
      values.flat()
    );
  },

  getAll() {
    return pool.query(
      `SELECT r.*, c.names AS cooperante_nombre
       FROM sivigila_reportes r
       LEFT JOIN cooperantes c ON c.id = r.id_cooperante
       ORDER BY r.fecha_registro DESC`
    );
  },

  getById(id) {
    return pool.query(
      `SELECT r.*, c.names AS cooperante_nombre
       FROM sivigila_reportes r
       LEFT JOIN cooperantes c ON c.id = r.id_cooperante
       WHERE r.id = ?`, [id]
    );
  },

  delete(id) {
    return pool.query('DELETE FROM sivigila_reportes WHERE id = ?', [id]);
  }
};

SivigilaReporteModel.STAT_COLS = STAT_COLS;

module.exports = SivigilaReporteModel;
