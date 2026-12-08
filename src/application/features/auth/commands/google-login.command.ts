import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type {
  AuthResultDto,
  GoogleLoginRequestDto,
  GoogleProfileDto,
} from '../../../../models/auth/auth.dtos.js';
import { toUserSafeDto } from '../../../../domain/documents/user.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IUserRepository } from '../../../interfaces/user-repository.interface.js';
import type { ITokenService } from '../../../interfaces/token-service.interface.js';
import type { IGoogleAuthService } from '../../../interfaces/google-auth-service.interface.js';

export class GoogleLoginCommand implements IRequest<AuthResultDto> {
  readonly __responseType?: AuthResultDto;
  constructor(public readonly payload: GoogleLoginRequestDto) {}
}

@injectable()
export class GoogleLoginHandler
  implements IRequestHandler<GoogleLoginCommand, AuthResultDto>
{
  constructor(
    @inject(DiTokens.UserRepository) private readonly users: IUserRepository,
    @inject(DiTokens.TokenService) private readonly tokens: ITokenService,
    @inject(DiTokens.GoogleAuthService)
    private readonly googleAuth: IGoogleAuthService,
  ) {}

  async handle(req: GoogleLoginCommand): Promise<AuthResultDto> {
    const idToken = req.payload.idToken?.trim() ?? '';
    const accessToken = req.payload.accessToken?.trim() ?? '';
    const code = req.payload.code?.trim() ?? '';
    const redirectUri = req.payload.redirectUri?.trim() ?? '';

    let profile: GoogleProfileDto;
    if (idToken) {
      profile = await this.googleAuth.verifyIdToken(idToken);
    } else if (accessToken) {
      profile = await this.googleAuth.verifyAccessToken(accessToken);
    } else if (code && redirectUri) {
      profile = await this.googleAuth.exchangeCode({ code, redirectUri });
    } else {
      throw new AppError(
        'Google idToken, accessToken, or authorization code is required',
        400,
        'VALIDATION_ERROR',
      );
    }

    let user = await this.users.findByGoogleIdOrEmail(
      profile.googleId,
      profile.email,
    );

    if (!user) {
      user = await this.users.addAsync({
        name: profile.name,
        email: profile.email,
        googleId: profile.googleId,
        authProvider: 'google',
        avatarUrl: profile.avatarUrl,
        plan: 'free',
        isDeleted: false,
      });
    } else {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = profile.googleId;
        dirty = true;
      }
      if (user.authProvider === 'local') {
        user.authProvider = 'both';
        dirty = true;
      }
      if (profile.avatarUrl && user.avatarUrl !== profile.avatarUrl) {
        user.avatarUrl = profile.avatarUrl;
        dirty = true;
      }
      if (!user.name && profile.name) {
        user.name = profile.name;
        dirty = true;
      }
      if (dirty) {
        user = await this.users.updateAsync(user);
      }
    }

    const sessionTokens = await this.tokens.createSessionTokens(user);
    return {
      message: `Signed in with Google as ${user.name}`,
      user: toUserSafeDto(user),
      ...sessionTokens,
    };
  }
}
