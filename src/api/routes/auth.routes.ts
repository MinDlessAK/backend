import crypto from 'crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { container } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import { AppError } from '../../models/base/app-error.js';
import type { AuthResultDto } from '../../models/auth/auth.dtos.js';
import { toUserSafeDto } from '../../domain/documents/user.document.js';
import type { Mediator } from '../../application/mediator/mediator.js';
import type { IGoogleAuthService } from '../../application/interfaces/google-auth-service.interface.js';
import { RegisterUserCommand } from '../../application/features/auth/commands/register-user.command.js';
import { LoginUserCommand } from '../../application/features/auth/commands/login-user.command.js';
import { RefreshSessionCommand } from '../../application/features/auth/commands/refresh-session.command.js';
import { LogoutUserCommand } from '../../application/features/auth/commands/logout-user.command.js';
import { GoogleLoginCommand } from '../../application/features/auth/commands/google-login.command.js';
import {
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.js';

interface DesktopOAuthSession {
  ready: boolean;
  expiresAt: number;
  payload?: AuthResultDto;
  error?: string;
}

const desktopOAuthSessions = new Map<string, DesktopOAuthSession>();

function pruneDesktopSessions(): void {
  const now = Date.now();
  for (const [key, entry] of desktopOAuthSessions.entries()) {
    if (entry.expiresAt <= now) {
      desktopOAuthSessions.delete(key);
    }
  }
}

function getCallbackUrl(req: Request): string {
  return `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
}

function renderOAuthHtml(opts: {
  title: string;
  body: string;
  isError?: boolean;
}): string {
  const accent = opts.isError ? '#EF5350' : '#4CAF50';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${opts.title}</title>
  <style>
    body { margin:0; font-family: system-ui, sans-serif; background:#050814; color:#E8EAED; display:flex; align-items:center; justify-content:center; min-height:100vh; }
    .card { background:#14161B; border:1px solid rgba(255,255,255,0.1); border-radius:20px; padding:32px; max-width:420px; text-align:center; }
    h2 { color:${accent}; margin:0 0 12px; }
    p { color:#9AA0A6; line-height:1.5; margin:0; }
  </style>
</head>
<body>
  <div class="card">
    <h2>${opts.title}</h2>
    <p>${opts.body}</p>
  </div>
</body>
</html>`;
}

export function createAuthRouter(): Router {
  const router = Router();

  const getMediator = (): Mediator =>
    container.resolve<Mediator>(DiTokens.Mediator);

  router.post(
    '/register',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new RegisterUserCommand(
            typeof req.body.name === 'string' ? req.body.name : '',
            typeof req.body.email === 'string' ? req.body.email : '',
            typeof req.body.password === 'string' ? req.body.password : '',
          ),
        );
        res.status(201).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/login',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new LoginUserCommand(
            typeof req.body.email === 'string' ? req.body.email : '',
            typeof req.body.password === 'string' ? req.body.password : '',
          ),
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/google',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new GoogleLoginCommand({
            idToken:
              typeof req.body.idToken === 'string' ? req.body.idToken : undefined,
            accessToken:
              typeof req.body.accessToken === 'string'
                ? req.body.accessToken
                : undefined,
            code: typeof req.body.code === 'string' ? req.body.code : undefined,
            redirectUri:
              typeof req.body.redirectUri === 'string'
                ? req.body.redirectUri
                : undefined,
          }),
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    '/google/start',
    (req: Request, res: Response, next: NextFunction) => {
      try {
        pruneDesktopSessions();
        const rawState = req.query.state;
        const state =
          typeof rawState === 'string' && rawState.length >= 16
            ? rawState
            : crypto.randomBytes(24).toString('hex');

        desktopOAuthSessions.set(state, {
          ready: false,
          expiresAt: Date.now() + 2 * 60 * 1000,
        });

        const googleAuth = container.resolve<IGoogleAuthService>(
          DiTokens.GoogleAuthService,
        );
        const authUrl = googleAuth.buildAuthUrl({
          redirectUri: getCallbackUrl(req),
          state,
        });

        res.status(200).json({ success: true, state, authUrl });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/google/callback', async (req: Request, res: Response) => {
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const oauthError =
      typeof req.query.error === 'string' ? req.query.error : '';

    if (!state || !desktopOAuthSessions.has(state)) {
      return res.status(400).send(
        renderOAuthHtml({
          title: 'Session Expired',
          body: 'This sign-in link has expired. Please try again from the Gemini app.',
          isError: true,
        }),
      );
    }

    if (oauthError || !code) {
      desktopOAuthSessions.set(state, {
        ready: true,
        error: oauthError || 'Google sign-in was cancelled',
        expiresAt: Date.now() + 60 * 1000,
      });
      return res.status(400).send(
        renderOAuthHtml({
          title: 'Sign-In Cancelled',
          body: 'Google sign-in was cancelled. You can close this tab and return to Gemini.',
          isError: true,
        }),
      );
    }

    try {
      const result = await getMediator().send(
        new GoogleLoginCommand({
          code,
          redirectUri: getCallbackUrl(req),
        }),
      );

      desktopOAuthSessions.set(state, {
        ready: true,
        payload: result,
        expiresAt: Date.now() + 60 * 1000,
      });

      return res.status(200).send(
        renderOAuthHtml({
          title: 'Signed in to Gemini!',
          body: `Welcome, ${result.user.name}. You can close this browser tab and return to the Gemini app.`,
        }),
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.';
      desktopOAuthSessions.set(state, {
        ready: true,
        error: message,
        expiresAt: Date.now() + 60 * 1000,
      });
      return res.status(500).send(
        renderOAuthHtml({
          title: 'Sign-In Failed',
          body: message,
          isError: true,
        }),
      );
    }
  });

  router.get(
    '/google/poll',
    (req: Request, res: Response, next: NextFunction) => {
      try {
        pruneDesktopSessions();
        const state = typeof req.query.state === 'string' ? req.query.state : '';
        const session = desktopOAuthSessions.get(state);

        if (!session) {
          throw new AppError(
            'OAuth session expired or not found',
            404,
            'OAUTH_STATE_EXPIRED',
          );
        }
        if (!session.ready) {
          return res.status(200).json({ success: true, ready: false });
        }

        desktopOAuthSessions.delete(state);
        if (session.error) {
          throw new AppError(session.error, 401, 'GOOGLE_AUTH_FAILED');
        }

        return res.status(200).json({
          success: true,
          ready: true,
          ...session.payload,
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    '/refresh',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new RefreshSessionCommand(
            typeof req.body.refreshToken === 'string'
              ? req.body.refreshToken
              : '',
          ),
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/logout',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new LogoutUserCommand(
            typeof req.body?.refreshToken === 'string'
              ? req.body.refreshToken
              : undefined,
          ),
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      user: req.user ? toUserSafeDto(req.user) : null,
    });
  });

  return router;
}
