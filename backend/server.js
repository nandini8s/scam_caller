import express from 'express';
import cors from 'cors';
import { DB_PATH, getDb, initDatabase } from './database.js';
import analysisRoutes from './routes/analysisRoutes.js';
import callRoutes from './routes/callRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import reputationRoutes from './routes/reputationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const PORT = Number(process.env.PORT || 5001);

export function createApp() {
  initDatabase();

  const app = express();
  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    try {
      const db = getDb();
      const row = db.prepare('SELECT 1 AS ok').get();
      res.json({
        status: 'ok',
        service: 'ScamShield AI Forensic API',
        database: row?.ok === 1 ? 'connected' : 'error',
        dbPath: DB_PATH,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        error: error.message,
      });
    }
  });

  app.use('/api/analyze', analysisRoutes);
  app.use('/api/calls', callRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/reputation', reputationRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use((err, req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      error: err.message || 'Internal server error',
    });
  });

  return app;
}

const app = createApp();

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => {
    console.log(`ScamShield AI backend listening on http://localhost:${PORT}`);
    console.log(`SQLite database initialized at ${DB_PATH}`);
  });
}

export default app;
