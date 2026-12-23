const fs = require('fs');
const path = require('path');

// Lightweight .env loader for local host scripts/tests (no external dotenv dependency)
function loadDotEnvIfPresent() {
  const envPath = path.resolve(__dirname, '../../../.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadDotEnvIfPresent();

function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${name}. Hãy kiểm tra file .env.`);
  }
  return String(v);
}

const PG_DATABASE = process.env.PG_DATABASE || 'phongtrox';
const MONGO_DATABASE = process.env.MONGO_DATABASE || 'phongtrox_logs';

const pgUser = process.env.PG_USER || process.env.PG_APP_USER || '';
const pgPassword = process.env.PG_PASSWORD || process.env.PG_APP_PASSWORD || '';
if (!pgUser || !pgPassword) {
  throw new Error('Thiếu thông tin đăng nhập PostgreSQL (PG_USER/PG_PASSWORD hoặc PG_APP_USER/PG_APP_PASSWORD).');
}

const minioAccessKey = process.env.MINIO_ACCESS_KEY || process.env.MINIO_ROOT_USER || '';
const minioSecretKey = process.env.MINIO_SECRET_KEY || process.env.MINIO_ROOT_PASSWORD || '';
if (!minioAccessKey || !minioSecretKey) {
  throw new Error('Thiếu thông tin đăng nhập MinIO (MINIO_ACCESS_KEY/MINIO_SECRET_KEY).');
}

let mongoUri = process.env.MONGO_URI || '';
if (!mongoUri && process.env.MONGO_APP_USER && process.env.MONGO_APP_PASSWORD) {
  const host = process.env.MONGO_HOST || '127.0.0.1';
  const port = process.env.MONGO_PORT || '27018';
  mongoUri = `mongodb://${encodeURIComponent(process.env.MONGO_APP_USER)}:${encodeURIComponent(process.env.MONGO_APP_PASSWORD)}@${host}:${port}/${MONGO_DATABASE}?authSource=${MONGO_DATABASE}`;
}
if (!mongoUri) {
  throw new Error('Thiếu MONGO_URI (hoặc MONGO_APP_USER/MONGO_APP_PASSWORD).');
}

const env = {
  PORT: Number(process.env.PORT || 8080),
  PG_HOST: process.env.PG_HOST || '127.0.0.1',
  PG_PORT: Number(process.env.PG_PORT || 5433),
  PG_DATABASE,
  PG_USER: pgUser,
  PG_PASSWORD: pgPassword,
  MONGO_DATABASE,
  MONGO_URI: mongoUri,
  MINIO_ENDPOINT: process.env.MINIO_ENDPOINT || '127.0.0.1',
  MINIO_PORT: Number(process.env.MINIO_PORT || 9000),
  MINIO_USE_SSL: String(process.env.MINIO_USE_SSL || 'false') === 'true',
  MINIO_ACCESS_KEY: minioAccessKey,
  MINIO_SECRET_KEY: minioSecretKey,
  MINIO_PUBLIC_BASE_URL: process.env.MINIO_PUBLIC_BASE_URL || 'http://127.0.0.1:9000',
  MINIO_PRESIGN_HOST: process.env.MINIO_PRESIGN_HOST || '127.0.0.1',
  MINIO_PRESIGN_PORT: Number(process.env.MINIO_PRESIGN_PORT || 9000),
  JWT_SECRET: requireEnv('JWT_SECRET'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  MEDIA_TOKEN_SECRET: requireEnv('MEDIA_TOKEN_SECRET'),
  CCCD_ENCRYPTION_KEY: requireEnv('CCCD_ENCRYPTION_KEY'),
  PRESIGN_EXPIRES_SECONDS: Number(process.env.PRESIGN_EXPIRES_SECONDS || 600),
  TRUST_CLOUDFLARED_PROXY: String(process.env.TRUST_CLOUDFLARED_PROXY || 'true') === 'true',
  DEMO_DEFAULT_PASSWORD: process.env.DEMO_DEFAULT_PASSWORD || '',
  PUBLIC_BUCKET: 'public-rooms',
  PRIVATE_BUCKET: 'private-evidence',
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_MIMES: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
};

module.exports = env;
