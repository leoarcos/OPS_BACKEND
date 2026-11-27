const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const Estadisticas = require('../services/estadisticasService');

router.get('/estadisticas-casos', async (req, res) => {
  try {
    const { nacionalidad, departamento, municipio, codigo_cie10 } = req.query;
    res.json(await Estadisticas.getEstadisticasCasos({ nacionalidad, departamento, municipio, codigo_cie10 }));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas', response: err.message });
  }
});

// ── Casos: conteos por país y departamento/estado (sin datos personales) ──
router.get('/casos-territorio', async (req, res) => {
  try {
    const [porPais] = await pool.query(
      `SELECT nacionalidad AS pais, COUNT(*) AS total FROM casos
       WHERE nacionalidad IS NOT NULL GROUP BY nacionalidad`);
    const [porDepartamento] = await pool.query(
      `SELECT nacionalidad AS pais, departamento, COUNT(*) AS total FROM casos
       WHERE nacionalidad IS NOT NULL AND departamento IS NOT NULL
       GROUP BY nacionalidad, departamento`);
    res.json({ porPais, porDepartamento });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener casos por territorio', response: err.message });
  }
});

// ── Cooperantes: listado público con proyectos ─────────────────────────────
router.get('/presencia', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*,
             c.names            AS cooperante_nombre,
             c.img              AS cooperante_img,
             c.email_contact    AS cooperante_email,
             c.phone_contact    AS cooperante_phone,
             c.address          AS cooperante_address,
             c.name_representative AS cooperante_rep
      FROM presencia_cooperantes p
      LEFT JOIN cooperantes c ON p.id_cooperante = c.id
      ORDER BY c.names ASC, p.id ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener presencia de cooperantes', response: err.message });
  }
});

// ── Servicios: catálogo público ────────────────────────────────────────────
router.get('/servicios', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM servicios ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener servicios', response: err.message });
  }
});

// ── SIVIGILA: opciones de filtro ──────────────────────────────────────────
router.get('/sivigila-opciones', async (req, res) => {
  try {
    res.json(await Estadisticas.getSivigilaOpciones());
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener opciones SIVIGILA', response: err.message });
  }
});

// ── SIVIGILA: estadísticas agregadas con filtros (evento, cooperante, año, ubicación) ──
router.get('/sivigila-stats', async (req, res) => {
  try {
    const { cod_evento, id_cooperante, anio, pais, cod_dpto, cod_mun } = req.query;
    res.json(await Estadisticas.getSivigilaStats({ cod_evento, id_cooperante, anio, pais, cod_dpto, cod_mun }));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas SIVIGILA', response: err.message });
  }
});

module.exports = router;
