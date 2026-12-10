import pino, { LoggerOptions } from 'pino';
import { env } from '../../config/env';

const options: LoggerOptions = {
  level: env.logLevel,
  // Jelszó és token semmilyen formában nem kerülhet a naplóba.
  redact: {
    paths: [
      'password',
      '*.password',
      'passwordHash',
      '*.passwordHash',
      'token',
      '*.token',
      'authorization',
      '*.authorization',
      'req.headers.authorization',
    ],
    censor: '[REDACTED]',
  },
};

if (env.nodeEnv === 'development') {
  options.transport = {
    target: 'pino-pretty',
    options: { colorize: true, translateTime: 'SYS:HH:MM:ss' },
  };
}

export const logger = pino(options);
