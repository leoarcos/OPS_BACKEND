const ApiKeyModel = require('../models/apiKeyModel');

// Valida el encabezado `x-api-key` y registra cada consulta en api_keys_log
async function authenticateApiKey(req, res, next) {
  const plain = req.headers['x-api-key'];
  if (!plain) return res.status(401).json({ error: 'API Key requerida en el encabezado x-api-key' });

  try {
    const key = await ApiKeyModel.findActiveByKey(String(plain).trim());
    if (!key || !key.activo) return res.status(403).json({ error: 'API Key inválida o inactiva' });
    if (key.fecha_expira && new Date(key.fecha_expira) < new Date(new Date().toDateString())) {
      return res.status(403).json({ error: 'API Key expirada' });
    }

    req.apiKey = key;
    const inicio = Date.now();
    res.on('finish', () => {
      ApiKeyModel.registrarUso({
        id_api_key:  key.id,
        metodo:      req.method,
        ruta:        req.originalUrl,
        status:      res.statusCode,
        ip:          req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress,
        duracion_ms: Date.now() - inicio
      }).catch(err => console.error('[apiKey] no se pudo registrar uso:', err.message));
    });
    next();
  } catch (err) {
    res.status(500).json({ error: 'Error validando API Key' });
  }
}

// Exige permiso de escritura en la API Key
function requireEscritura(req, res, next) {
  if (req.apiKey?.permisos !== 'escritura') {
    return res.status(403).json({ error: 'La API Key no tiene permiso de escritura' });
  }
  next();
}

module.exports = { authenticateApiKey, requireEscritura };
