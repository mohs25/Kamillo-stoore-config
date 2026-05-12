import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const resolveFromBackend = (value, fallback) => {
  const target = value || fallback;
  return path.isAbsolute(target) ? target : path.resolve(backendRoot, target);
};

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  HOST: process.env.HOST || '0.0.0.0',
  PORT: Number(process.env.PORT || 3000),
  JWT_SECRET: process.env.JWT_SECRET || 'local-erp-development-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '12h',
  DB_FILE: resolveFromBackend(process.env.DB_FILE, './database/erp.sqlite'),
  UPLOAD_DIR: resolveFromBackend(process.env.UPLOAD_DIR, './uploads'),
  BACKUP_DIR: resolveFromBackend(process.env.BACKUP_DIR, './backups'),
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  SEED_ADMIN_USERNAME: process.env.SEED_ADMIN_USERNAME || 'admin',
  SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || 'admin12345',
  SEED_ADMIN_FULL_NAME: process.env.SEED_ADMIN_FULL_NAME || 'System Administrator',
  BACKEND_ROOT: backendRoot
};

for (const dir of [path.dirname(env.DB_FILE), env.UPLOAD_DIR, env.BACKUP_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

export default env;
