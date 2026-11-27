const pool = require('../config/db');
const mnpos = require('../data/mnpo.json');

// Restricción territorial según el rol del usuario:
//   Usuario Departamental → solo su país y departamento
//   Usuario Municipal     → además, solo su municipio
//   Administrador (y cualquier otro rol) → sin restricción
//
// Formatos guardados:
//   users:               pais 'COLOMBIA'; en Colombia departamento = código DANE y municipio = cod_mnpo
//   casos:               nacionalidad 'Colombia'; departamento = código (Colombia); municipio = NOMBRE
//   reporte_cooperantes: pais 'COLOMBIA'; dpto y mnpo = códigos (Colombia)
// Fuera de Colombia todos guardan el nombre escrito a mano.

const normalizar = (v) => String(v ?? '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]/g, '');

function nombreMunicipio(departamento, municipio) {
  const m = mnpos.find(x => String(x.cod_dptop) === String(departamento) && String(x.cod_mnpo) === String(municipio));
  return m ? m.nombre_mnpo : municipio;
}

async function cargarTerritorio(req, res, next) {
  try {
    const [[u]] = await pool.query(
      'SELECT rol, pais, departamento, municipio, state FROM users WHERE id = ?', [req.user.id]);
    if (!u || u.state != 1) return res.status(403).json({ error: 'Usuario inactivo o inexistente' });

    req.territorio = null;
    if (u.rol === 'Usuario Departamental' || u.rol === 'Usuario Municipal') {
      req.territorio = { rol: u.rol, pais: u.pais, departamento: u.departamento };
      if (u.rol === 'Usuario Municipal') {
        req.territorio.municipio = u.municipio;
        req.territorio.municipioNombre = normalizar(u.pais) === 'colombia'
          ? nombreMunicipio(u.departamento, u.municipio)
          : u.municipio;
      }
    }
    next();
  } catch (err) {
    res.status(500).json({ error: 'Error al validar el territorio del usuario', response: err.message });
  }
}

function casoEnTerritorio(t, caso) {
  if (!t) return true;
  if (!caso) return false;
  if (normalizar(caso.nacionalidad) !== normalizar(t.pais)) return false;
  if (normalizar(caso.departamento) !== normalizar(t.departamento)) return false;
  if (t.municipio && normalizar(caso.municipio) !== normalizar(t.municipioNombre)) return false;
  return true;
}

function reporteEnTerritorio(t, r) {
  if (!t) return true;
  if (!r) return false;
  if (normalizar(r.pais) !== normalizar(t.pais)) return false;
  if (normalizar(r.dpto) !== normalizar(t.departamento)) return false;
  if (t.municipio && normalizar(r.mnpo) !== normalizar(t.municipio)) return false;
  return true;
}

const FUERA = { error: 'El registro está fuera del territorio asignado a su usuario' };

module.exports = { cargarTerritorio, casoEnTerritorio, reporteEnTerritorio, FUERA };
