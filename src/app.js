const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');

const userRoutes = require('./routes/userRoutes');
const cooperantesRoutes = require('./routes/cooperantesRoutes');
const presenciaCooperantesRoutes = require('./routes/presenciaCooperantesRoutes');
const eventoRoutes = require('./routes/eventoRoutes');
const casosRoutes    = require('./routes/casosRoutes');
const publicRoutes   = require('./routes/publicRoutes');
const geocodeRoutes  = require('./routes/geocodeRoute');
const catalogosRoutes = require('./routes/catalogosRoutes');
const apiKeyRoutes   = require('./routes/apiKeyRoutes');
const apiV1Routes    = require('./routes/apiV1Routes');

const { init } = require('./socket');

const app = express();
const server = http.createServer(app);

const io = init(server); // Inicializamos socket.io aquí

const corsOptions = {
  origin: true,                   // refleja el origen de la petición (permite cualquiera)
  methods: ['GET','POST','PUT','DELETE','PATCH','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','x-api-key'],
  credentials: true,
};
app.use(cors(corsOptions));
app.options(/(.*)/, cors(corsOptions)); // preflight Express 5 — regex en vez de '*'
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use('/api/users', userRoutes);
app.use('/api/cooperantes', cooperantesRoutes);
app.use('/api/presenciaCooperantes', presenciaCooperantesRoutes);

app.use('/api/eventos', eventoRoutes);
app.use('/api/casos',    casosRoutes);
app.use('/api/public',   publicRoutes);
app.use('/api/geocode',  geocodeRoutes);
app.use('/api/catalogos', catalogosRoutes);
app.use('/api/apikeys',  apiKeyRoutes);
app.use('/api/v1',       apiV1Routes);   // API externa (x-api-key)

// Los archivos de eventos ya no se sirven de forma estática: se descargan por /api/eventos/files/:filename (requiere sesión)

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
