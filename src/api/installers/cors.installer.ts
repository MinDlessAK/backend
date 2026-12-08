import cors from 'cors';
import type { Express } from 'express';
import type { AppConfig } from '../../models/base/app.config.js';

export const CorsInstaller = {
  install(app: Express, config: AppConfig): void {
    const rawOrigin = config.cors.origin;
    const corsOrigin =
      rawOrigin === '*'
        ? true
        : rawOrigin.split(',').map((origin) => origin.trim());

    app.use(
      cors({
        origin: corsOrigin,
        methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      }),
    );
  },
};
