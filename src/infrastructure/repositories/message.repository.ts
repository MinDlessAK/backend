import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';
import {
  MessageModel,
  type MessageDocument,
} from '../../domain/documents/message.document.js';
import type { IMessageRepository } from '../../application/interfaces/message-repository.interface.js';
import { RepositoryBase } from './base/repository.base.js';

@injectable()
export class MessageRepository
  extends RepositoryBase<MessageDocument>
  implements IMessageRepository
{
  constructor(
    @inject(DiTokens.UserContext) user: UserContextModel,
    @inject(DiTokens.UserHeader) headers: UserHeaderModel,
  ) {
    super(MessageModel, user, headers);
  }

  async findByChatId(chatId: string, limit = 30): Promise<MessageDocument[]> {
    return this.find({ chatId })
      .orderBy({ createdAt: 1 })
      .take(limit)
      .toArray();
  }

  async deleteByChatId(chatId: string): Promise<void> {
    await this.model.deleteMany({ chatId }).exec();
  }
}
