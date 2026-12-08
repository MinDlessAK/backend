import dotenv from 'dotenv';
import type { AppConfig } from '../../models/base/app.config.js';

const REQUIRED_VARS = [
  'MONGODB_URI',
  'GEMINI_API_KEY',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
] as const;

export function loadConfig(): AppConfig {
  dotenv.config();

  if (process.env.NODE_ENV !== 'test') {
    const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}`,
      );
    }
  }

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    trustProxy: 1,
    mongo: {
      connectionString: process.env.MONGODB_URI || '',
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET || 'test-access-secret',
      refreshSecret: process.env.JWT_REFRESH_SECRET || 'test-refresh-secret',
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '30m',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '1d',
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      defaultModel: process.env.GEMINI_DEFAULT_MODEL || 'gemini-3.5-flash-lite',
    },
    googleOAuth: {
      webClientId: process.env.GOOGLE_WEB_CLIENT_ID || '',
      webClientSecret: process.env.GOOGLE_WEB_CLIENT_SECRET || '',
      androidClientId: process.env.GOOGLE_ANDROID_CLIENT_ID || '',
    },
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
    },
  };
}
