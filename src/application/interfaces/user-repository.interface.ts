import type { UserDocument } from '../../domain/documents/user.document.js';
import type { IRepositoryBase } from './base/repository-base.interface.js';

export interface IUserRepository extends IRepositoryBase<UserDocument> {
  findByEmail(email: string, includePassword?: boolean): Promise<UserDocument | null>;
  findByGoogleIdOrEmail(googleId: string, email: string): Promise<UserDocument | null>;
}
