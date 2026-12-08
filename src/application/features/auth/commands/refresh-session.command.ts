import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import type { AuthResultDto } from '../../../../models/auth/auth.dtos.js';
import { toUserSafeDto } from '../../../../domain/documents/user.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { ITokenService } from '../../../interfaces/token-service.interface.js';

export class RefreshSessionCommand implements IRequest<AuthResultDto> {
  readonly __responseType?: AuthResultDto;
  constructor(public readonly refreshToken: string) {}
}

@injectable()
export class RefreshSessionHandler
  implements IRequestHandler<RefreshSessionCommand, AuthResultDto>
{
  constructor(
    @inject(DiTokens.TokenService) private readonly tokens: ITokenService,
  ) {}

  async handle(req: RefreshSessionCommand): Promise<AuthResultDto> {
    const result = await this.tokens.rotateRefreshToken(req.refreshToken);
    return {
      user: toUserSafeDto(result.user),
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    };
  }
}
