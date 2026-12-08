import type { UserDocument } from '../../domain/documents/user.document.js';
import type { AuthTokensDto } from '../../models/auth/auth.dtos.js';

export interface ITokenService {
  createSessionTokens(user: UserDocument): Promise<AuthTokensDto>;
  rotateRefreshToken(
    rawRefreshToken: string,
  ): Promise<{ user: UserDocument } & AuthTokensDto>;
  revokeRefreshToken(rawRefreshToken?: string): Promise<void>;
  verifyAccessToken(token: string): { sub: string; email: string };
}
