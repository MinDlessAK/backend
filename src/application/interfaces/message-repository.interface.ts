import type { MessageDocument } from '../../domain/documents/message.document.js';
import type { IRepositoryBase } from './base/repository-base.interface.js';

export interface IMessageRepository extends IRepositoryBase<MessageDocument> {
  findByChatId(chatId: string, limit?: number): Promise<MessageDocument[]>;
  deleteByChatId(chatId: string): Promise<void>;
}
