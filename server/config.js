import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');

dotenv.config({ path: path.join(ROOT, '.env') });

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: num(process.env.PORT, 3210),
  db: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: num(process.env.MYSQL_PORT, 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'windhub',
  },
  jwtSecret: process.env.JWT_SECRET || 'windhub-dev-secret-change-me-2027',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  userJwtExpiresIn: process.env.USER_JWT_EXPIRES_IN || '30d',
  demoShowCode: String(process.env.DEMO_SHOW_CODE ?? 'true') === 'true',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',').map((s) => s.trim()).filter(Boolean),
  uploadDir: path.resolve(ROOT, process.env.UPLOAD_DIR || 'uploads'),
  maxUploadMb: num(process.env.MAX_UPLOAD_MB, 2),
  publicRecordEnabled: String(process.env.PUBLIC_RECORD_ENABLED ?? 'true') === 'true',
  version: '1.0.0',
};

