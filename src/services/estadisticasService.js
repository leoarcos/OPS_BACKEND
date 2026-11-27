const pool = require('../config/db');
const { STAT_COLS } = require('../models/sivigilaReporteModel');

// ══════════════════════════════════════════════════════════════
//  SIVIGILA
// ══════════════════════════════════════════════════════════════

// Filtros sobre sivigila_reportes (alias r)
function whereReportes({ cod_evento, id_cooperante, anio }) {
  const where = [];
  const params = [];
  if (cod_evento)    { where.push('r.cod_evento = ?');    params.push(cod_evento); }
  if (id_cooperante) { where.push('r.id_cooperante = ?'); params.push(id_cooperante); }
  if (anio)          { where.push('r.anio = ?');          params.push(Number(anio)); }
  return { where, params };
}

// Filtros de reporte + ubicación de residencia sobre sivigila_reportes_geo (alias g)
function whereGeo(filtros) {
  const { where, params } = whereReportes(filtros);
  if (filtros.pais)     { where.push('g.pais = ?');     params.push(filtros.pais); }
  if (filtros.cod_dpto) { where.push('g.cod_dpto = ?'); params.push(filtros.cod_dpto); }
  if (filtros.cod_mun)  { where.push('g.cod_mun = ?');  params.push(filtros.cod_mun); }
  return { where, params };
}

const toWhere = (where) => (where.length ? `WHERE ${where.join(' AND ')}` : '');

async function getSivigilaOpciones() {
  const [eventos] = await pool.query(
    `SELECT DISTINCT cod_evento, evento FROM sivigila_reportes
     WHERE evento IS NOT NULL ORDER BY evento ASC`
  );
  const [cooperantes] = await pool.query(
    `SELECT DISTINCT r.id_cooperante, c.names AS nombre
     FROM sivigila_reportes r
     LEFT JOIN cooperantes c ON c.id = r.id_cooperante
     ORDER BY nombre ASC`
  );
  const [anios] = await pool.query(
    `SELECT DISTINCT anio FROM sivigila_reportes ORDER BY anio DESC`
  );
  const [departamentos] = await pool.query(
    `SELECT DISTINCT pais, cod_dpto, departamento FROM sivigila_reportes_geo
     WHERE cod_dpto IS NOT NULL ORDER BY pais ASC, departamento ASC`
  );
  const [municipios] = await pool.query(
    `SELECT DISTINCT pais, cod_dpto, cod_mun, municipio FROM sivigila_reportes_geo
     WHERE cod_mun IS NOT NULL ORDER BY municipio ASC`
  );
  return { eventos, cooperantes, anios, departamentos, municipios };
}

async function getSivigilaStats(filtros = {}) {
  const geoFiltro = !!(filtros.pais || filtros.cod_dpto || filtros.cod_mun);
  const rep = whereReportes(filtros);
  const geo = whereGeo(filtros);

  let totals, porEvento, porSemana;

  if (!geoFiltro) {
    // Sin filtro geográfico: totales guardados por reporte (incluye reportes anteriores al desglose geográfico)
    const sumCols = STAT_COLS
      .filter(c => c !== 'total')
      .map(c => `COALESCE(SUM(r.${c}), 0) AS ${c}`)
      .join(',\n        ');
    [[totals]] = await pool.query(`
      SELECT COALESCE(SUM(r.total_registros), 0) AS total_registros,
        ${sumCols},
        COUNT(*) AS total_reportes
      FROM sivigila_reportes r ${toWhere(rep.where)}
    `, rep.params);

    [porEvento] = await pool.query(`
      SELECT r.evento, COALESCE(SUM(r.total_registros), 0) AS total
      FROM sivigila_reportes r ${toWhere(rep.where)}
      GROUP BY r.evento ORDER BY total DESC
    `, rep.params);

    [porSemana] = await pool.query(`
      SELECT s.semana,
        COALESCE(SUM(s.total), 0)           AS total,
        COALESCE(SUM(s.total_colombia), 0)  AS total_colombia,
        COALESCE(SUM(s.total_venezuela), 0) AS total_venezuela
      FROM sivigila_reportes_semanas s
      INNER JOIN sivigila_reportes r ON r.id = s.id_reporte
      ${toWhere(rep.where)}
      GROUP BY s.semana ORDER BY s.semana ASC
    `, rep.params);
  } else {
    // Con filtro geográfico: todo sale del desglose por municipio de residencia
    const sumCols = STAT_COLS
      .filter(c => c !== 'total')
      .map(c => `COALESCE(SUM(g.${c}), 0) AS ${c}`)
      .join(',\n        ');
    [[totals]] = await pool.query(`
      SELECT COALESCE(SUM(g.total), 0) AS total_registros,
        ${sumCols},
        COUNT(DISTINCT g.id_reporte) AS total_reportes
      FROM sivigila_reportes_geo g
      INNER JOIN sivigila_reportes r ON r.id = g.id_reporte
      ${toWhere(geo.where)}
    `, geo.params);

    [porEvento] = await pool.query(`
      SELECT r.evento, COALESCE(SUM(g.total), 0) AS total
      FROM sivigila_reportes_geo g
      INNER JOIN sivigila_reportes r ON r.id = g.id_reporte
      ${toWhere(geo.where)}
      GROUP BY r.evento ORDER BY total DESC
    `, geo.params);

    [porSemana] = await pool.query(`
      SELECT g.semana,
        COALESCE(SUM(g.total), 0)           AS total,
        COALESCE(SUM(g.total_colombia), 0)  AS total_colombia,
        COALESCE(SUM(g.total_venezuela), 0) AS total_venezuela
      FROM sivigila_reportes_geo g
      INNER JOIN sivigila_reportes r ON r.id = g.id_reporte
      ${toWhere([...geo.where, 'g.semana > 0'])}
      GROUP BY g.semana ORDER BY g.semana ASC
    `, geo.params);
  }

  const [porDepartamento] = await pool.query(`
    SELECT g.pais, g.cod_dpto, g.departamento,
      COALESCE(SUM(g.total), 0)           AS total,
      COALESCE(SUM(g.total_colombia), 0)  AS total_colombia,
      COALESCE(SUM(g.total_venezuela), 0) AS total_venezuela
    FROM sivigila_reportes_geo g
    INNER JOIN sivigila_reportes r ON r.id = g.id_reporte
    ${toWhere(geo.where)}
    GROUP BY g.pais, g.cod_dpto, g.departamento ORDER BY total DESC
  `, geo.params);

  const [porMunicipio] = await pool.query(`
    SELECT g.pais, g.cod_dpto, g.departamento, g.cod_mun, g.municipio,
      MAX(g.lat) AS lat, MAX(g.lon) AS lon,
      COALESCE(SUM(g.total), 0)           AS total,
      COALESCE(SUM(g.total_colombia), 0)  AS total_colombia,
      COALESCE(SUM(g.total_venezuela), 0) AS total_venezuela
    FROM sivigila_reportes_geo g
    INNER JOIN sivigila_reportes r ON r.id = g.id_reporte
    ${toWhere(geo.where)}
    GROUP BY g.pais, g.cod_dpto, g.departamento, g.cod_mun, g.municipio ORDER BY total DESC
  `, geo.params);

  // Reportes del filtro que no tienen desglose geográfico (cargados antes de esta versión)
  const [[{ sin_geo }]] = await pool.query(`
    SELECT COUNT(*) AS sin_geo FROM sivigila_reportes r
    ${toWhere([...rep.where, 'NOT EXISTS (SELECT 1 FROM sivigila_reportes_geo g WHERE g.id_reporte = r.id)'])}
  `, rep.params);

  return { totals, porEvento, porSemana, porDepartamento, porMunicipio, reportesSinGeo: Number(sin_geo), filtroGeografico: geoFiltro };
}

async function getSivigilaReportes(filtros = {}) {
  const rep = whereReportes(filtros);
  const [rows] = await pool.query(`
    SELECT r.id, r.id_cooperante, c.names AS cooperante_nombre, r.cod_evento, r.evento,
           r.semana_inicial, r.semana_final, r.anio, r.total_registros, r.fecha_registro
    FROM sivigila_reportes r
    LEFT JOIN cooperantes c ON c.id = r.id_cooperante
    ${toWhere(rep.where)}
    ORDER BY r.fecha_registro DESC
  `, rep.params);
  return rows;
}

// ══════════════════════════════════════════════════════════════
//  CASOS
// ══════════════════════════════════════════════════════════════

async function getEstadisticasCasos(filtros = {}) {
  const where = [];
  const params = [];
  if (filtros.nacionalidad)   { where.push('c.nacionalidad = ?');   params.push(filtros.nacionalidad); }
  if (filtros.departamento)   { where.push('c.departamento = ?');   params.push(filtros.departamento); }
  if (filtros.municipio)      { where.push('c.municipio = ?');      params.push(filtros.municipio); }
  if (filtros.id_institucion) { where.push('c.id_institucion = ?'); params.push(filtros.id_institucion); }
  if (filtros.codigo_cie10)   {
    where.push('EXISTS (SELECT 1 FROM casos_diagnosticos d WHERE d.id_caso = c.id AND d.codigo = ?)');
    params.push(filtros.codigo_cie10);
  }
  const w = toWhere(where);
  const q = async (sql) => (await pool.query(sql, params))[0];

  const [{ total }] = await q(`SELECT COUNT(*) AS total FROM casos c ${w}`);

  const porGenero = await q(
    `SELECT COALESCE(c.genero,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.genero ORDER BY total DESC`);
  const porEdad = await q(
    `SELECT COALESCE(c.edad,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.edad ORDER BY total DESC`);
  const porNacionalidad = await q(
    `SELECT COALESCE(c.nacionalidad,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.nacionalidad ORDER BY total DESC`);
  const porDepartamento = await q(
    `SELECT COALESCE(c.departamento,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.departamento ORDER BY total DESC LIMIT 10`);
  const porMunicipio = await q(
    `SELECT COALESCE(c.municipio,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.municipio ORDER BY total DESC LIMIT 10`);
  const porMes = await q(
    `SELECT DATE_FORMAT(c.fecha_registro,'%Y-%m') AS label, COUNT(*) AS total
     FROM casos c
     ${toWhere([...where, 'c.fecha_registro >= DATE_SUB(NOW(), INTERVAL 12 MONTH)'])}
     GROUP BY label ORDER BY label`);
  const porNecesidad = await q(
    `SELECT n.necesidad AS label, COUNT(*) AS total
     FROM casos_necesidades_salud n INNER JOIN casos c ON c.id = n.id_caso ${w}
     GROUP BY n.necesidad ORDER BY total DESC LIMIT 10`);
  const porDiagnostico = await q(
    `SELECT CONCAT_WS(' – ', d.codigo, MAX(d.descripcion)) AS label, d.codigo, COUNT(*) AS total
     FROM casos_diagnosticos d INNER JOIN casos c ON c.id = d.id_caso ${w}
     GROUP BY d.codigo ORDER BY total DESC LIMIT 10`);
  const porEstado = await q(
    `SELECT sc.estado_caso AS label, COUNT(DISTINCT sc.id_caso) AS total
     FROM seguimiento_casos sc
     INNER JOIN (
       SELECT id_caso, MAX(fecha_seguimiento) AS ultima
       FROM seguimiento_casos GROUP BY id_caso
     ) ult ON sc.id_caso = ult.id_caso AND sc.fecha_seguimiento = ult.ultima
     INNER JOIN casos c ON c.id = sc.id_caso
     ${w}
     GROUP BY sc.estado_caso ORDER BY total DESC`);
  const porAfiliacion = await q(
    `SELECT COALESCE(c.afiliacion_salud,'Sin especificar') AS label, COUNT(*) AS total
     FROM casos c ${w} GROUP BY c.afiliacion_salud ORDER BY total DESC`);

  return { total, porGenero, porEdad, porNacionalidad, porDepartamento,
           porMunicipio, porMes, porNecesidad, porDiagnostico, porEstado, porAfiliacion };
}

module.exports = { getSivigilaOpciones, getSivigilaStats, getSivigilaReportes, getEstadisticasCasos };
