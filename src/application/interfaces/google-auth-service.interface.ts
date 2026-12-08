import type { GoogleProfileDto } from '../../models/auth/auth.dtos.js';

export interface IGoogleAuthService {
  verifyIdToken(idToken: string): Promise<GoogleProfileDto>;
  verifyAccessToken(accessToken: string): Promise<GoogleProfileDto>;
  exchangeCode(input: { code: string; redirectUri: string }): Promise<GoogleProfileDto>;
  buildAuthUrl(input: { redirectUri: string; state: string }): string;
}
