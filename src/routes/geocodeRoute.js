const router = require('express').Router();
const https  = require('https');

// Proxy para Photon (Komoot / OpenStreetMap) — sin restricciones CORS ni rate-limit estricto
// El bias lat/lon centra la búsqueda en Colombia-Ecuador-Venezuela para evitar homónimos
router.get('/search', (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);

  const path = `/api/?q=${encodeURIComponent(q)}&limit=1&lat=5&lon=-72`;

  const options = {
    hostname: 'photon.komoot.io',
    port: 443,
    path,
    method: 'GET',
    headers: {
      'User-Agent': 'OPS-Observatorio/1.0 (admin@observatorio.ops)',
      'Accept': 'application/json',
    },
  };

  const request = https.request(options, (response) => {
    let data = '';
    response.on('data', chunk => { data += chunk; });
    response.on('end', () => {
      console.log(`[geocode] "${q}" → HTTP ${response.statusCode}`);
      if (res.headersSent) return;
      try {
        const geojson = JSON.parse(data);
        // Transformar GeoJSON → [{lat, lon}] para que el frontend no cambie
        const result = (geojson.features || []).map(f => ({
          lat: String(f.geometry.coordinates[1]),
          lon: String(f.geometry.coordinates[0]),
          display_name: f.properties?.name || '',
        }));
        res.json(result);
      } catch (e) {
        console.error('[geocode] parse error:', e.message, data.substring(0, 120));
        res.json([]);
      }
    });
  });

  request.on('error', err => {
    console.error('[geocode] error:', err.message);
    if (!res.headersSent) res.json([]);
  });

  request.setTimeout(10000, () => {
    request.destroy();
    if (!res.headersSent) res.json([]);
  });

  request.end();
});

module.exports = router;
