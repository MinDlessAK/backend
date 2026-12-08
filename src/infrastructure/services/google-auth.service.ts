import { OAuth2Client } from 'google-auth-library';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import { AppError } from '../../models/base/app-error.js';
import type { GoogleOAuthConfig } from '../../models/base/app.config.js';
import type { GoogleProfileDto } from '../../models/auth/auth.dtos.js';
import type { IGoogleAuthService } from '../../application/interfaces/google-auth-service.interface.js';

@injectable()
export class GoogleAuthService implements IGoogleAuthService {
  private cachedClient: OAuth2Client | null = null;

  constructor(
    @inject(DiTokens.GoogleOAuthConfig)
    private readonly config: GoogleOAuthConfig,
  ) {}

  private getAcceptedAudiences(): string[] {
    return [this.config.webClientId, this.config.androidClientId].filter(
      (id) => typeof id === 'string' && id.trim().length > 0,
    );
  }

  private getOAuthClient(): OAuth2Client {
    if (!this.cachedClient) {
      this.cachedClient = new OAuth2Client(
        this.config.webClientId,
        this.config.webClientSecret,
      );
    }
    return this.cachedClient;
  }

  async verifyIdToken(idToken: string): Promise<GoogleProfileDto> {
    const audiences = this.getAcceptedAudiences();
    if (audiences.length === 0) {
      throw new AppError(
        'Google Sign-In is not configured on the server',
        500,
        'GOOGLE_NOT_CONFIGURED',
      );
    }

    try {
      const ticket = await this.getOAuthClient().verifyIdToken({
        idToken,
        audience: audiences,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email || payload.email_verified !== true) {
        throw new AppError(
          'Google account email is missing or unverified',
          401,
          'GOOGLE_UNVERIFIED_EMAIL',
        );
      }

      return {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name || payload.email.split('@')[0],
        avatarUrl: payload.picture || '',
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Invalid or expired Google ID token',
        401,
        'INVALID_GOOGLE_TOKEN',
      );
    }
  }

  async verifyAccessToken(accessToken: string): Promise<GoogleProfileDto> {
    const audiences = this.getAcceptedAudiences();
    if (audiences.length === 0) {
      throw new AppError(
        'Google Sign-In is not configured on the server',
        500,
        'GOOGLE_NOT_CONFIGURED',
      );
    }

    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!tokenInfoRes.ok) {
      throw new AppError(
        'Invalid or expired Google access token',
        401,
        'INVALID_GOOGLE_TOKEN',
      );
    }

    const tokenInfo = (await tokenInfoRes.json()) as {
      aud?: string;
      azp?: string;
    };
    const tokenAud = tokenInfo.aud || tokenInfo.azp || '';
    if (!audiences.includes(tokenAud)) {
      throw new AppError(
        'Google token audience mismatch',
        401,
        'GOOGLE_AUDIENCE_MISMATCH',
      );
    }

    const userInfoRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!userInfoRes.ok) {
      throw new AppError(
        'Failed to fetch Google user profile',
        401,
        'INVALID_GOOGLE_TOKEN',
      );
    }

    const profile = (await userInfoRes.json()) as {
      sub: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    if (!profile.email || profile.email_verified !== true) {
      throw new AppError(
        'Google account email is missing or unverified',
        401,
        'GOOGLE_UNVERIFIED_EMAIL',
      );
    }

    return {
      googleId: profile.sub,
      email: profile.email.toLowerCase(),
      name: profile.name || profile.email.split('@')[0],
      avatarUrl: profile.picture || '',
    };
  }

  async exchangeCode(input: {
    code: string;
    redirectUri: string;
  }): Promise<GoogleProfileDto> {
    if (!this.config.webClientId || !this.config.webClientSecret) {
      throw new AppError(
        'Google Web OAuth secret is not configured on the server',
        500,
        'GOOGLE_NOT_CONFIGURED',
      );
    }

    const client = new OAuth2Client(
      this.config.webClientId,
      this.config.webClientSecret,
      input.redirectUri,
    );

    try {
      const { tokens } = await client.getToken(input.code);
      if (tokens.id_token) {
        return this.verifyIdToken(tokens.id_token);
      }
      if (tokens.access_token) {
        return this.verifyAccessToken(tokens.access_token);
      }
      throw new AppError(
        'Google did not return a valid token',
        401,
        'INVALID_GOOGLE_TOKEN',
      );
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Failed to exchange Google authorization code',
        401,
        'GOOGLE_CODE_EXCHANGE_FAILED',
      );
    }
  }

  buildAuthUrl(input: { redirectUri: string; state: string }): string {
    if (!this.config.webClientId) {
      throw new AppError(
        'Google Web Client ID is not configured',
        500,
        'GOOGLE_NOT_CONFIGURED',
      );
    }
    const params = new URLSearchParams({
      client_id: this.config.webClientId,
      redirect_uri: input.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state: input.state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }
}
