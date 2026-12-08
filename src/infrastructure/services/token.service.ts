import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import { AppError } from '../../models/base/app-error.js';
import type { JwtConfig } from '../../models/base/app.config.js';
import type { AuthTokensDto } from '../../models/auth/auth.dtos.js';
import type { UserDocument } from '../../domain/documents/user.document.js';
import type { ITokenService } from '../../application/interfaces/token-service.interface.js';
import type { IRefreshTokenRepository } from '../../application/interfaces/refresh-token-repository.interface.js';
import type { IUserRepository } from '../../application/interfaces/user-repository.interface.js';

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function getRefreshExpiryDate(rawRefreshToken: string): Date {
  const decoded = jwt.decode(rawRefreshToken) as { exp?: number } | null;
  if (decoded?.exp) {
    return new Date(decoded.exp * 1000);
  }
  return new Date(Date.now() + 24 * 60 * 60 * 1000);
}

@injectable()
export class TokenService implements ITokenService {
  constructor(
    @inject(DiTokens.JwtConfig) private readonly jwtConfig: JwtConfig,
    @inject(DiTokens.RefreshTokenRepository)
    private readonly refreshTokens: IRefreshTokenRepository,
    @inject(DiTokens.UserRepository) private readonly users: IUserRepository,
  ) {}

  private signAccessToken(user: UserDocument): string {
    return jwt.sign(
      { sub: String(user._id), email: user.email, type: 'access' },
      this.jwtConfig.accessSecret,
      { expiresIn: this.jwtConfig.accessExpiresIn } as SignOptions,
    );
  }

  private signRefreshToken(user: UserDocument): string {
    return jwt.sign(
      { sub: String(user._id), jti: crypto.randomUUID(), type: 'refresh' },
      this.jwtConfig.refreshSecret,
      { expiresIn: this.jwtConfig.refreshExpiresIn } as SignOptions,
    );
  }

  verifyAccessToken(token: string): { sub: string; email: string } {
    try {
      const payload = jwt.verify(token, this.jwtConfig.accessSecret) as {
        sub: string;
        email: string;
      };
      return { sub: payload.sub, email: payload.email };
    } catch (err) {
      if (err instanceof Error && err.name === 'TokenExpiredError') {
        throw new AppError('Access token expired', 401, 'TOKEN_EXPIRED');
      }
      throw new AppError('Invalid access token', 401, 'INVALID_TOKEN');
    }
  }

  async createSessionTokens(user: UserDocument): Promise<AuthTokensDto> {
    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshToken(user);

    await this.refreshTokens.addAsync({
      userId: String(user._id),
      tokenHash: hashToken(refreshToken),
      expiresAt: getRefreshExpiryDate(refreshToken),
      revoked: false,
      isDeleted: false,
    });

    return { accessToken, refreshToken };
  }

  async rotateRefreshToken(
    rawRefreshToken: string,
  ): Promise<{ user: UserDocument } & AuthTokensDto> {
    if (!rawRefreshToken) {
      throw new AppError('Refresh token is required', 400, 'VALIDATION_ERROR');
    }

    let payload: { sub: string };
    try {
      payload = jwt.verify(
        rawRefreshToken,
        this.jwtConfig.refreshSecret,
      ) as { sub: string };
    } catch (err) {
      if (err instanceof Error && err.name === 'TokenExpiredError') {
        throw new AppError(
          'Session expired. Please sign in again.',
          401,
          'REFRESH_EXPIRED',
        );
      }
      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await this.refreshTokens.findByTokenHash(tokenHash);

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new AppError(
        'Refresh token is revoked or expired',
        401,
        'REFRESH_REVOKED',
      );
    }

    const user = await this.users.getById(payload.sub).first();
    if (!user) {
      throw new AppError('User account not found', 401, 'UNAUTHORIZED');
    }

    stored.revoked = true;
    await this.refreshTokens.updateAsync(stored);

    const tokens = await this.createSessionTokens(user);
    return { user, ...tokens };
  }

  async revokeRefreshToken(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    await this.refreshTokens.revokeByTokenHash(hashToken(rawRefreshToken));
  }
}
