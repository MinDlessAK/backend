import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';
import {
  RefreshTokenModel,
  type RefreshTokenDocument,
} from '../../domain/documents/refresh-token.document.js';
import type { IRefreshTokenRepository } from '../../application/interfaces/refresh-token-repository.interface.js';
import { RepositoryBase } from './base/repository.base.js';

@injectable()
export class RefreshTokenRepository
  extends RepositoryBase<RefreshTokenDocument>
  implements IRefreshTokenRepository
{
  constructor(
    @inject(DiTokens.UserContext) user: UserContextModel,
    @inject(DiTokens.UserHeader) headers: UserHeaderModel,
  ) {
    super(RefreshTokenModel, user, headers);
  }

  async findByTokenHash(
    tokenHash: string,
  ): Promise<RefreshTokenDocument | null> {
    return this.find({ tokenHash }).first();
  }

  async revokeByTokenHash(tokenHash: string): Promise<void> {
    await this.model
      .updateOne(
        { tokenHash },
        { $set: { revoked: true, updatedBy: this.getChangedByModel() } },
      )
      .exec();
  }
}
