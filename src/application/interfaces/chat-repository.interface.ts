import type { ChatDocument } from '../../domain/documents/chat.document.js';
import type { IRepositoryBase } from './base/repository-base.interface.js';

export interface IChatRepository extends IRepositoryBase<ChatDocument> {
  findByIdAndUser(chatId: string, userId: string): Promise<ChatDocument | null>;
  listByUser(userId: string, limit?: number): Promise<ChatDocument[]>;
  updateTitle(
    chatId: string,
    userId: string,
    title: string,
  ): Promise<ChatDocument | null>;
}
