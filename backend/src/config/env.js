require('dotenv').config();
const crypto = require('crypto');

const parsePositiveInt = (value, fallback, min = 1, max = 64) => {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.min(parsed, max);
};

// Deriva una clave estable de 32 bytes para AES-256-GCM desde API_KEY_ENCRYPTION_SECRET (o fallback local determinista)
const rawSecret =
  process.env.API_KEY_ENCRYPTION_SECRET ||
  process.env.DATABASE_URL ||
  'voxelis-local-dev-encryption-secret-change-in-production';

const encryptionKeyBuffer = crypto.createHash('sha256').update(rawSecret).digest();

const allowedOriginsString =
  process.env.CORS_ALLOWED_ORIGINS ||
  process.env.FRONTEND_URL ||
  'http://localhost:5173';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePositiveInt(process.env.PORT, 3001, 1, 65535),
  databaseUrl: process.env.DATABASE_URL || '',
  allowedOrigins: new Set(
    allowedOriginsString
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  ),
  maxFileSizeMb: parsePositiveInt(
    process.env.MAX_FILE_SIZE_MB || process.env.AZURE_STORAGE_MAX_FILE_SIZE_MB,
    1024,
    1,
    4096
  ),
  // Límites de concurrencia optimizados por defecto para servidores económicos (ej. Azure B1s/B1ms ~$12/mes)
  concurrency: {
    ffmpeg: parsePositiveInt(process.env.MAX_CONCURRENT_FFMPEG, 2, 1, 16),
    whisper: parsePositiveInt(process.env.MAX_CONCURRENT_WHISPER, 3, 1, 16),
    youtube: parsePositiveInt(process.env.MAX_CONCURRENT_YOUTUBE, 2, 1, 16),
    ffmpegThreads: parsePositiveInt(process.env.FFMPEG_THREADS, 1, 1, 8),
  },
  encryptionKeyBuffer,
  hasExplicitEncryptionSecret: Boolean(process.env.API_KEY_ENCRYPTION_SECRET),
};

module.exports = { env };
