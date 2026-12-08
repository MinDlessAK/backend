import type { RefreshTokenDocument } from '../../domain/documents/refresh-token.document.js';
import type { IRepositoryBase } from './base/repository-base.interface.js';

export interface IRefreshTokenRepository
  extends IRepositoryBase<RefreshTokenDocument> {
  findByTokenHash(tokenHash: string): Promise<RefreshTokenDocument | null>;
  revokeByTokenHash(tokenHash: string): Promise<void>;
}
