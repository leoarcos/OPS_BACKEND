const fs    = require('fs');
const path  = require('path');
const SivigilaReporteModel = require('../models/sivigilaReporteModel');

const eventosPath = path.join(__dirname, '../../documentos/eventos');

function listEventosFiles(req, res) {
  fs.readdir(eventosPath, (err, files) => {
    if (err) return res.status(500).json({ error: 'No se pudo listar archivos' });

    const items = files
      .filter(f => /\.(xlsx|xls)$/i.test(f))
      .map(f => {
        const filePath = path.join(eventosPath, f);
        const stat     = fs.statSync(filePath);
        return { filename: f, size: stat.size, fecha: stat.mtime };
      })
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    res.json({ files: items });
  });
}

function downloadFile(req, res) {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(eventosPath, filename);
  fs.access(filePath, fs.constants.F_OK, err => {
    if (err) return res.status(404).json({ error: 'Archivo no encontrado' });
    res.download(filePath);
  });
}

function uploadEvento(req, res) {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  res.json({ message: 'Archivo guardado', filename: req.file.filename });
}

async function guardarReporte(req, res) {
  try {
    const {
      id_cooperante, cod_evento, evento, semana_inicial, semana_final, anio, filename, id_usuario, nombre_usuario,
      total_registros, total_colombia, total_venezuela, total_masculino, total_femenino,
      total_cabecera, total_rural, total_centro_poblado,
      total_subsidiado, total_contributivo, total_no_asegurado, total_excepcion,
      total_primera_infancia, total_infancia, total_adolescencia, total_juventud, total_adultez, total_vejez,
      semanas, geo
    } = req.body;

    // Validar duplicado: mismo cooperante + evento + año + rango de semanas
    const pool = require('../config/db');
    const [[existing]] = await pool.query(
      `SELECT id FROM sivigila_reportes
       WHERE id_cooperante = ? AND cod_evento = ? AND anio = ?
         AND semana_inicial = ? AND semana_final = ?
       LIMIT 1`,
      [id_cooperante, cod_evento ?? null, anio, semana_inicial, semana_final]
    );
    if (existing) {
      return res.status(409).json({
        error: 'Ya existe un reporte para este cooperante, evento, año y rango de semanas.',
        id_existente: existing.id
      });
    }

    const [result] = await SivigilaReporteModel.create({
      id_cooperante, cod_evento, evento, semana_inicial, semana_final, anio, filename, id_usuario, nombre_usuario,
      total_registros, total_colombia, total_venezuela, total_masculino, total_femenino,
      total_cabecera, total_rural, total_centro_poblado,
      total_subsidiado, total_contributivo, total_no_asegurado, total_excepcion,
      total_primera_infancia, total_infancia, total_adolescencia, total_juventud, total_adultez, total_vejez
    });

    if (semanas && semanas.length) {
      await SivigilaReporteModel.createSemanas(result.insertId, semanas);
    }
    if (geo && geo.length) {
      await SivigilaReporteModel.createGeo(result.insertId, geo);
    }

    res.json({ message: 'Reporte guardado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al guardar reporte' });
  }
}

async function getReportes(req, res) {
  try {
    const [rows] = await SivigilaReporteModel.getAll();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener reportes' });
  }
}

async function deleteEvento(req, res) {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(eventosPath, filename);
  try {
    // Elimina también el registro del reporte para que deje de sumar en las estadísticas
    const pool = require('../config/db');
    const [reps] = await pool.query('SELECT id FROM sivigila_reportes WHERE filename = ?', [filename]);
    for (const r of reps) {
      await pool.query('DELETE FROM sivigila_reportes_semanas WHERE id_reporte = ?', [r.id]);
      await pool.query('DELETE FROM sivigila_reportes_geo WHERE id_reporte = ?', [r.id]);
      await SivigilaReporteModel.delete(r.id);
    }
    fs.unlink(filePath, err => {
      if (err && !reps.length) return res.status(404).json({ error: 'Archivo no encontrado' });
      res.json({ message: 'Eliminado' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar el reporte' });
  }
}

module.exports = { listEventosFiles, downloadFile, uploadEvento, guardarReporte, getReportes, deleteEvento };
