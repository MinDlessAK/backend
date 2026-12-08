import type { NextFunction, Request, Response } from 'express';
import { container, type DependencyContainer } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import { AppError } from '../../models/base/app-error.js';
import {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';
import type { UserDocument } from '../../domain/documents/user.document.js';
import type { IUserRepository } from '../../application/interfaces/user-repository.interface.js';
import type { ITokenService } from '../../application/interfaces/token-service.interface.js';

export interface AuthenticatedRequest extends Request {
  user?: UserDocument | null;
  scope?: DependencyContainer;
}

function createRequestScope(
  req: Request,
  user?: UserDocument | null,
): DependencyContainer {
  const scope = container.createChildContainer();
  scope.registerInstance(
    DiTokens.UserContext,
    user
      ? new UserContextModel({
          Id: String(user._id),
          Name: user.name,
          Email: user.email,
        })
      : new UserContextModel(),
  );
  scope.registerInstance(
    DiTokens.UserHeader,
    new UserHeaderModel({
      CorrelationId: req.header('x-correlation-id'),
      UserAgent: req.header('user-agent'),
    }),
  );
  return scope;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

async function resolveUserFromToken(token: string): Promise<UserDocument> {
  const tokenService = container.resolve<ITokenService>(DiTokens.TokenService);
  const userRepo = container.resolve<IUserRepository>(DiTokens.UserRepository);

  const payload = tokenService.verifyAccessToken(token);
  const user = await userRepo.getById(payload.sub).first();
  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }
  return user;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    req.user = await resolveUserFromToken(token);
    req.scope = createRequestScope(req, req.user);
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      req.scope = createRequestScope(req, null);
      return next();
    }
    req.user = await resolveUserFromToken(token);
    req.scope = createRequestScope(req, req.user);
    return next();
  } catch (err) {
    return next(err);
  }
}
