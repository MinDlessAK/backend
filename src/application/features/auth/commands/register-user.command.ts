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

export class RegisterUserCommand implements IRequest<AuthResultDto> {
  readonly __responseType?: AuthResultDto;
  constructor(
    public readonly name: string,
    public readonly email: string,
    public readonly password: string,
  ) {}
}

@injectable()
export class RegisterUserHandler
  implements IRequestHandler<RegisterUserCommand, AuthResultDto>
{
  constructor(
    @inject(DiTokens.UserRepository) private readonly users: IUserRepository,
    @inject(DiTokens.TokenService) private readonly tokens: ITokenService,
  ) {}

  async handle(req: RegisterUserCommand): Promise<AuthResultDto> {
    const name = req.name.trim();
    const email = req.email.trim().toLowerCase();
    const password = req.password;

    if (name.length < 2) {
      throw new AppError('Name must be at least 2 characters', 400, 'VALIDATION_ERROR');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new AppError('Please enter a valid email address', 400, 'VALIDATION_ERROR');
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400, 'VALIDATION_ERROR');
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.users.addAsync({
      name,
      email,
      passwordHash,
      authProvider: 'local',
      avatarUrl: '',
      plan: 'free',
      isDeleted: false,
    });

    const sessionTokens = await this.tokens.createSessionTokens(user);
    return {
      message: 'Account created successfully',
      user: toUserSafeDto(user),
      ...sessionTokens,
    };
  }
}
