import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';
import {
  UserModel,
  type UserDocument,
} from '../../domain/documents/user.document.js';
import type { IUserRepository } from '../../application/interfaces/user-repository.interface.js';
import { RepositoryBase } from './base/repository.base.js';

@injectable()
export class UserRepository
  extends RepositoryBase<UserDocument>
  implements IUserRepository
{
  constructor(
    @inject(DiTokens.UserContext) user: UserContextModel,
    @inject(DiTokens.UserHeader) headers: UserHeaderModel,
  ) {
    super(UserModel, user, headers);
  }

  async findByEmail(
    email: string,
    includePassword = false,
  ): Promise<UserDocument | null> {
    const query = this.model.findOne({
      email: email.trim().toLowerCase(),
      ...this.activeFilter(),
    });
    if (includePassword) {
      query.select('+passwordHash');
    }
    return query.lean<UserDocument>().exec();
  }

  async findByGoogleIdOrEmail(
    googleId: string,
    email: string,
  ): Promise<UserDocument | null> {
    return this.find({
      $or: [{ googleId }, { email: email.trim().toLowerCase() }],
    }).first();
  }
}
