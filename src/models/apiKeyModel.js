const crypto = require('crypto');
const pool   = require('../config/db');

// Migración: tablas de API Keys y bitácora de consumo (MySQL ≥ 5.7)
(async () => {
  const sqls = [
    `CREATE TABLE IF NOT EXISTS api_keys (
       id              INT AUTO_INCREMENT PRIMARY KEY,
       nombre          VARCHAR(150) NOT NULL,
       key_prefix      VARCHAR(20)  NOT NULL,
       key_hash        CHAR(64)     NOT NULL UNIQUE,
       id_cooperante   INT NULL,
       permisos        VARCHAR(20)  NOT NULL DEFAULT 'lectura',
       activo          TINYINT(1)   NOT NULL DEFAULT 1,
       fecha_expira    DATE NULL,
       total_usos      INT          NOT NULL DEFAULT 0,
       ultimo_uso      DATETIME NULL,
       id_usuario      INT NULL,
       nombre_usuario  VARCHAR(255) NULL,
       fecha_creacion  DATETIME DEFAULT CURRENT_TIMESTAMP,
       INDEX idx_api_keys_coop (id_cooperante)
     )`,
    `CREATE TABLE IF NOT EXISTS api_keys_log (
       id          BIGINT AUTO_INCREMENT PRIMARY KEY,
       id_api_key  INT NOT NULL,
       metodo      VARCHAR(10),
       ruta        VARCHAR(500),
       status      SMALLINT,
       ip          VARCHAR(64),
       duracion_ms INT,
       fecha       DATETIME DEFAULT CURRENT_TIMESTAMP,
       INDEX idx_log_key_fecha (id_api_key, fecha),
       FOREIGN KEY (id_api_key) REFERENCES api_keys(id) ON DELETE CASCADE
     )`
  ];
  for (const sql of sqls) {
    try { await pool.query(sql); } catch (err) { console.error('[apiKeyModel] migración:', err.message); }
  }
})();

const hashKey = (plain) => crypto.createHash('sha256').update(plain).digest('hex');

const ApiKeyModel = {

  hashKey,

  // Genera la clave en texto plano (solo se devuelve una vez) y guarda su hash
  async create({ nombre, id_cooperante, permisos, fecha_expira, id_usuario, nombre_usuario }) {
    const plain  = `ops_${crypto.randomBytes(24).toString('hex')}`;
    const prefix = plain.slice(0, 12);
    const [res] = await pool.query(
      `INSERT INTO api_keys (nombre, key_prefix, key_hash, id_cooperante, permisos, fecha_expira, id_usuario, nombre_usuario)
       VALUES (?,?,?,?,?,?,?,?)`,
      [nombre, prefix, hashKey(plain), id_cooperante || null,
       permisos === 'escritura' ? 'escritura' : 'lectura',
       fecha_expira || null, id_usuario || null, nombre_usuario || null]
    );
    return { id: res.insertId, key: plain, key_prefix: prefix };
  },

  async getAll() {
    const [rows] = await pool.query(
      `SELECT k.id, k.nombre, k.key_prefix, k.id_cooperante, c.names AS cooperante_nombre,
              k.permisos, k.activo, k.fecha_expira, k.total_usos, k.ultimo_uso,
              k.nombre_usuario, k.fecha_creacion
       FROM api_keys k
       LEFT JOIN cooperantes c ON c.id = k.id_cooperante
       ORDER BY k.fecha_creacion DESC`
    );
    return rows;
  },

  async findActiveByKey(plain) {
    const [[row]] = await pool.query(
      `SELECT id, nombre, id_cooperante, permisos, activo, fecha_expira
       FROM api_keys WHERE key_hash = ? LIMIT 1`,
      [hashKey(plain)]
    );
    return row || null;
  },

  async setActivo(id, activo) {
    const [res] = await pool.query(`UPDATE api_keys SET activo = ? WHERE id = ?`, [activo ? 1 : 0, id]);
    return res.affectedRows > 0;
  },

  async delete(id) {
    const [res] = await pool.query(`DELETE FROM api_keys WHERE id = ?`, [id]);
    return res.affectedRows > 0;
  },

  async registrarUso({ id_api_key, metodo, ruta, status, ip, duracion_ms }) {
    await pool.query(
      `INSERT INTO api_keys_log (id_api_key, metodo, ruta, status, ip, duracion_ms) VALUES (?,?,?,?,?,?)`,
      [id_api_key, metodo, String(ruta).slice(0, 500), status, ip, duracion_ms]
    );
    await pool.query(
      `UPDATE api_keys SET total_usos = total_usos + 1, ultimo_uso = NOW() WHERE id = ?`,
      [id_api_key]
    );
  },

  async getLog({ id_api_key, limit = 200 }) {
    const params = [];
    let where = '';
    if (id_api_key) { where = 'WHERE l.id_api_key = ?'; params.push(id_api_key); }
    params.push(Math.min(Number(limit) || 200, 1000));
    const [rows] = await pool.query(
      `SELECT l.id, l.id_api_key, k.nombre AS api_key_nombre, k.key_prefix,
              l.metodo, l.ruta, l.status, l.ip, l.duracion_ms, l.fecha
       FROM api_keys_log l
       INNER JOIN api_keys k ON k.id = l.id_api_key
       ${where}
       ORDER BY l.fecha DESC
       LIMIT ?`,
      params
    );
    return rows;
  }
};

module.exports = ApiKeyModel;
