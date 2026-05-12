import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import env from './config/env.js';
import routes from './routes/index.js';
import { initDatabase } from './database/schema.js';
import { runMigrations } from './database/migration.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';

initDatabase();
runMigrations();

const app = express();


app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const allowed = [
      ...env.CORS_ORIGINS,
      ...(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)
    ];
    if (allowed.some((o) => origin === o || origin.startsWith(o))) {
      return callback(null, true);
    }
    if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(origin)) {
      return callback(null, true);
    }
    if (env.NODE_ENV === 'production' && /\.vercel\.app$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/uploads', express.static(env.UPLOAD_DIR));

app.use('/api', rateLimiter, routes);

const frontendDist = path.join(env.BACKEND_ROOT, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    next();
    return;
  }
  res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
    if (error) next();
  });
});

app.use(notFound);
app.use(errorHandler);

export default app;
