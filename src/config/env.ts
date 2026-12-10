import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Hiányzó környezeti változó: ${name} (lásd .env.example)`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value !== undefined && value !== '' ? value : fallback;
}

function integer(name: string, fallback: number): number {
  const raw = optional(name, String(fallback));
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`A(z) ${name} környezeti változó nem egész szám: ${raw}`);
  }
  return parsed;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 16) {
  throw new Error('A JWT_SECRET legalább 16 karakter hosszú legyen.');
}

export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: integer('PORT', 3000),
  logLevel: optional('LOG_LEVEL', 'info'),
  corsOrigin: optional('CORS_ORIGIN', 'http://localhost:5173'),
  db: {
    host: optional('DB_HOST', 'localhost'),
    port: integer('DB_PORT', 5432),
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    name: required('DB_NAME'),
  },
  redis: {
    host: optional('REDIS_HOST', 'localhost'),
    port: integer('REDIS_PORT', 6379),
  },
  cacheTtlSeconds: integer('CACHE_TTL_SECONDS', 60),
  geocodeCacheTtlSeconds: integer('GEOCODE_CACHE_TTL_SECONDS', 60 * 60 * 24 * 30),
  jwtSecret,
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '1h'),
  bcryptSaltRounds: integer('BCRYPT_SALT_ROUNDS', 10),
  smtp: {
    host: optional('SMTP_HOST', ''),
    port: integer('SMTP_PORT', 587),
    user: optional('SMTP_USER', ''),
    pass: optional('SMTP_PASS', ''),
    from: optional('MAIL_FROM', 'Szállásfoglalás <no-reply@szallasfoglalas.local>'),
  },
  nominatim: {
    url: optional('NOMINATIM_URL', 'https://nominatim.openstreetmap.org'),
    userAgent: optional('NOMINATIM_USER_AGENT', 'szallasfoglalas-beadando/1.0'),
  },
  rateLimit: {
    windowSeconds: integer('RATE_LIMIT_WINDOW_SECONDS', 60),
    max: integer('RATE_LIMIT_MAX', 100),
    authMax: integer('AUTH_RATE_LIMIT_MAX', 10),
  },
};
