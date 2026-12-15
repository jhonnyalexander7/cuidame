import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createPatientRoutes } from './routes/patientRoutes.js';
import { createPharmacyRoutes } from './routes/pharmacyRoutes.js';
import { createJobRoutes } from './routes/jobRoutes.js';

export function createApp(store) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins.length ? config.corsOrigins : true,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'cuidame-api', storageMode: store.mode });
  });

  app.use('/api', createAuthRoutes(store));
  app.use('/api', createPatientRoutes(store));
  app.use('/api', createPharmacyRoutes(store));
  app.use('/api', createJobRoutes(store));

  app.use((err, _req, res, _next) => {
    console.error('[cuidame-api error]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}
