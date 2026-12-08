import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../models/base/app-error.js';
import {
  ForbiddenException,
  NotFoundException,
  ValidatorException,
} from '../../application/exceptions/validator.exception.js';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  const message =
    err instanceof Error ? err.message : 'Something went wrong';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
  } else if (err instanceof ValidatorException) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
  } else if (err instanceof NotFoundException) {
    statusCode = 404;
    code = 'NOT_FOUND';
  } else if (err instanceof ForbiddenException) {
    statusCode = 403;
    code = 'FORBIDDEN';
  }

  if (statusCode >= 500) {
    console.error('[Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    code,
    message,
  });
}
