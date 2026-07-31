const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');

router.get('/estadisticas-casos', async (req, res) => {
  try {
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM casos`);

    const [porGenero] = await pool.query(
      `SELECT COALESCE(genero,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY genero ORDER BY total DESC`
    );
    const [porEdad] = await pool.query(
      `SELECT COALESCE(edad,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY edad ORDER BY total DESC`
    );
    const [porNacionalidad] = await pool.query(
      `SELECT COALESCE(nacionalidad,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY nacionalidad ORDER BY total DESC`
    );
    const [porDepartamento] = await pool.query(
      `SELECT COALESCE(departamento,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY departamento ORDER BY total DESC LIMIT 10`
    );
    const [porMunicipio] = await pool.query(
      `SELECT COALESCE(municipio,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY municipio ORDER BY total DESC LIMIT 10`
    );
    const [porMes] = await pool.query(
      `SELECT DATE_FORMAT(fecha_registro,'%Y-%m') AS label, COUNT(*) AS total
       FROM casos
       WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY label ORDER BY label`
    );
    const [porNecesidad] = await pool.query(
      `SELECT necesidad AS label, COUNT(*) AS total
       FROM casos_necesidades_salud GROUP BY necesidad ORDER BY total DESC LIMIT 10`
    );
    const [porEstado] = await pool.query(
      `SELECT sc.estado_caso AS label, COUNT(DISTINCT sc.id_caso) AS total
       FROM seguimiento_casos sc
       INNER JOIN (
         SELECT id_caso, MAX(fecha_seguimiento) AS ultima
         FROM seguimiento_casos GROUP BY id_caso
       ) ult ON sc.id_caso = ult.id_caso AND sc.fecha_seguimiento = ult.ultima
       GROUP BY sc.estado_caso ORDER BY total DESC`
    );
    const [porAfiliacion] = await pool.query(
      `SELECT COALESCE(afiliacion_salud,'Sin especificar') AS label, COUNT(*) AS total
       FROM casos GROUP BY afiliacion_salud ORDER BY total DESC`
    );

    res.json({ total, porGenero, porEdad, porNacionalidad, porDepartamento,
               porMunicipio, porMes, porNecesidad, porEstado, porAfiliacion });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener estadísticas', response: err.message });
  }
});

module.exports = router;
