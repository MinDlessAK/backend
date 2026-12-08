import { Router } from 'express';
import mongoose from 'mongoose';

const DB_STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const readyState = mongoose.connection.readyState;
    res.status(200).json({
      success: true,
      status: 'ok',
      db: DB_STATES[readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
