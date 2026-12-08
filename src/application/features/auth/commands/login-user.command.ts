import bcrypt from 'bcryptjs';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type { AuthResultDto } from '../../../../models/auth/auth.dtos.js';
import { toUserSafeDto } from '../../../../domain/documents/user.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IUserRepository } from '../../../interfaces/user-repository.interface.js';
import type { ITokenService } from '../../../interfaces/token-service.interface.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class LoginUserCommand implements IRequest<AuthResultDto> {
  readonly __responseType?: AuthResultDto;
  constructor(
    public readonly email: string,
    public readonly password: string,
  ) {}
}

@injectable()
export class LoginUserHandler
  implements IRequestHandler<LoginUserCommand, AuthResultDto>
{
  constructor(
    @inject(DiTokens.UserRepository) private readonly users: IUserRepository,
    @inject(DiTokens.TokenService) private readonly tokens: ITokenService,
  ) {}

  async handle(req: LoginUserCommand): Promise<AuthResultDto> {
    const email = req.email.trim().toLowerCase();
    const password = req.password;

    if (!EMAIL_REGEX.test(email) || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    const user = await this.users.findByEmail(email, true);
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.passwordHash) {
      throw new AppError(
        'This account uses Google Sign-In. Please tap Continue with Google.',
        400,
        'USE_GOOGLE_SIGNIN',
      );
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const sessionTokens = await this.tokens.createSessionTokens(user);
    return {
      message: 'Welcome back!',
      user: toUserSafeDto(user),
      ...sessionTokens,
    };
  }
}
