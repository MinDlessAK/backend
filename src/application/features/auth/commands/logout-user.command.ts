import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { ITokenService } from '../../../interfaces/token-service.interface.js';

export class LogoutUserCommand implements IRequest<{ message: string }> {
  readonly __responseType?: { message: string };
  constructor(public readonly refreshToken?: string) {}
}

@injectable()
export class LogoutUserHandler
  implements IRequestHandler<LogoutUserCommand, { message: string }>
{
  constructor(
    @inject(DiTokens.TokenService) private readonly tokens: ITokenService,
  ) {}

  async handle(req: LogoutUserCommand): Promise<{ message: string }> {
    await this.tokens.revokeRefreshToken(req.refreshToken);
    return { message: 'Signed out successfully' };
  }
}
