import 'reflect-metadata';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppConfig } from '../models/base/app.config.js';
import { ProgramInstaller } from './installers/program.installer.js';
import { CorsInstaller } from './installers/cors.installer.js';
import { RateLimitInstaller } from './installers/rate-limit.installer.js';
import { DomainInstaller } from '../domain/domain.installer.js';
import { ApplicationInstaller } from '../application/application.installer.js';
import { InfrastructureInstaller } from '../infrastructure/infrastructure.installer.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createChatRouter } from './routes/chat.routes.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/error-handler.middleware.js';

export async function registerLayers(config: AppConfig): Promise<void> {
  ProgramInstaller.install(config);
  ApplicationInstaller.install();
  DomainInstaller.install();
  await InfrastructureInstaller.install();
}

export function createApp(config: AppConfig): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());
  CorsInstaller.install(app, config);

  // Supports up to 4 compressed multimodal base64 images
  app.use(express.json({ limit: '25mb' }));
  RateLimitInstaller.install(app);

  app.get('/', (_req, res) => {
    res.json({
      name: 'Gemini Clone API',
      status: 'running',
      health: '/api/health',
    });
  });

  app.use('/api/health', createHealthRouter());
  app.use('/api/auth', createAuthRouter());
  app.use('/api', createChatRouter());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
