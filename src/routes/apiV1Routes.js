const express = require('express');
const router  = express.Router();
const { authenticateApiKey, requireEscritura } = require('../middleware/apiKeyMiddleware');
const Estadisticas  = require('../services/estadisticasService');
const CasosService  = require('../services/casosService');
const { buscarCie10 } = require('./catalogosRoutes');

// ══════════════════════════════════════════════════════════════
//  API externa para IPS y cooperantes — autenticación por API Key
//  Encabezado requerido:  x-api-key: ops_xxxxxxxx...
//  Si la API Key está asociada a un cooperante, solo ve y registra datos de ese cooperante.
// ══════════════════════════════════════════════════════════════
router.use(authenticateApiKey);

const CIE10_RE = /^[A-Z][0-9]{2}(\.[0-9X]{1,2})?$/;
const scopeCoop = (req) => req.apiKey.id_cooperante || null;

const puedeVerCaso = (req, caso) =>
  !scopeCoop(req) || String(caso.id_institucion) === String(scopeCoop(req));

function validarDiagnosticos(diagnosticos) {
  if (diagnosticos === undefined) return null;
  if (!Array.isArray(diagnosticos)) return 'diagnosticos debe ser un arreglo';
  for (const [i, d] of diagnosticos.entries()) {
    const cod = String(d?.codigo || '').trim().toUpperCase();
    if (!CIE10_RE.test(cod)) return `diagnosticos[${i}].codigo no es un código CIE-10 válido (ej. A97.0)`;
  }
  if (diagnosticos.filter(d => d.tipo === 'Principal').length > 1) return 'Solo puede haber un diagnóstico Principal';
  return null;
}

// ── Estado / identificación de la API Key ─────────────────────
router.get('/estado', (req, res) => {
  res.json({
    ok: true,
    api_key: req.apiKey.nombre,
    permisos: req.apiKey.permisos,
    id_cooperante: req.apiKey.id_cooperante,
    fecha: new Date().toISOString()
  });
});

// ── Catálogos ─────────────────────────────────────────────────
router.get('/catalogos/cie10', (req, res) => {
  res.json(buscarCie10(req.query.q, Math.min(Number(req.query.limit) || 50, 500)));
});

// ── SIVIGILA ──────────────────────────────────────────────────
router.get('/sivigila/opciones', async (req, res) => {
  try { res.json(await Estadisticas.getSivigilaOpciones()); }
  catch (err) { res.status(500).json({ error: 'Error al obtener opciones', response: err.message }); }
});

router.get('/sivigila/reportes', async (req, res) => {
  try {
    const { cod_evento, anio } = req.query;
    const id_cooperante = scopeCoop(req) || req.query.id_cooperante;
    res.json(await Estadisticas.getSivigilaReportes({ cod_evento, anio, id_cooperante }));
  } catch (err) { res.status(500).json({ error: 'Error al obtener reportes', response: err.message }); }
});

router.get('/sivigila/estadisticas', async (req, res) => {
  try {
    const { cod_evento, anio, pais, cod_dpto, cod_mun } = req.query;
    const id_cooperante = scopeCoop(req) || req.query.id_cooperante;
    res.json(await Estadisticas.getSivigilaStats({ cod_evento, anio, id_cooperante, pais, cod_dpto, cod_mun }));
  } catch (err) { res.status(500).json({ error: 'Error al obtener estadísticas', response: err.message }); }
});

// ── Casos / atenciones ────────────────────────────────────────
router.get('/casos/estadisticas', async (req, res) => {
  try {
    const { nacionalidad, departamento, municipio, codigo_cie10 } = req.query;
    res.json(await Estadisticas.getEstadisticasCasos({
      nacionalidad, departamento, municipio, codigo_cie10, id_institucion: scopeCoop(req)
    }));
  } catch (err) { res.status(500).json({ error: 'Error al obtener estadísticas', response: err.message }); }
});

router.get('/casos', async (req, res) => {
  try {
    const casos = await CasosService.getAll();
    res.json(casos.filter(c => puedeVerCaso(req, c)));
  } catch (err) { res.status(500).json({ error: 'Error al obtener casos', response: err.message }); }
});

router.get('/casos/:id', async (req, res) => {
  try {
    const caso = await CasosService.getById(req.params.id);
    if (!caso || !puedeVerCaso(req, caso)) return res.status(404).json({ error: 'Caso no encontrado' });
    res.json(caso);
  } catch (err) { res.status(500).json({ error: 'Error al obtener caso', response: err.message }); }
});

router.get('/casos/:id/seguimientos', async (req, res) => {
  try {
    const caso = await CasosService.getById(req.params.id);
    if (!caso || !puedeVerCaso(req, caso)) return res.status(404).json({ error: 'Caso no encontrado' });
    res.json(await CasosService.getSeguimientos(req.params.id));
  } catch (err) { res.status(500).json({ error: 'Error al obtener seguimientos', response: err.message }); }
});

router.post('/casos', requireEscritura, async (req, res) => {
  try {
    const data = req.body || {};
    if (!data.num_identificacion) return res.status(400).json({ error: 'num_identificacion es obligatorio' });
    const errDiag = validarDiagnosticos(data.diagnosticos);
    if (errDiag) return res.status(400).json({ error: errDiag });

    const id = await CasosService.create({
      ...data,
      id_institucion: scopeCoop(req) || data.id_institucion || null,
      id_registra: null
    });
    res.status(201).json({ message: 'Caso registrado', id });
  } catch (err) { res.status(500).json({ error: 'Error al registrar caso', response: err.message }); }
});

router.post('/casos/:id/seguimientos', requireEscritura, async (req, res) => {
  try {
    const caso = await CasosService.getById(req.params.id);
    if (!caso || !puedeVerCaso(req, caso)) return res.status(404).json({ error: 'Caso no encontrado' });
    const { tipo_seguimiento, estado_caso, descripcion, pais, departamento, municipio } = req.body || {};
    if (!tipo_seguimiento || !estado_caso) return res.status(400).json({ error: 'tipo_seguimiento y estado_caso son obligatorios' });
    const id = await CasosService.addSeguimiento({
      id_caso: req.params.id, id_usuario: null, nombre_usuario: `API: ${req.apiKey.nombre}`,
      tipo_seguimiento, estado_caso, descripcion, pais, departamento, municipio
    });
    res.status(201).json({ message: 'Seguimiento registrado', id });
  } catch (err) { res.status(500).json({ error: 'Error al registrar seguimiento', response: err.message }); }
});

router.use((req, res) => res.status(404).json({ error: 'Recurso no encontrado en /api/v1' }));

module.exports = router;
