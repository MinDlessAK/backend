import rateLimit from 'express-rate-limit';
import type { Express } from 'express';

export const RateLimitInstaller = {
  install(app: Express): void {
    const apiLimiter = rateLimit({
      windowMs: 60 * 1000,
      max: 60,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please slow down.',
      },
    });
    app.use('/api', apiLimiter);
  },
};
