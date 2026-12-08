import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';
import {
  ChatModel,
  type ChatDocument,
} from '../../domain/documents/chat.document.js';
import type { IChatRepository } from '../../application/interfaces/chat-repository.interface.js';
import { RepositoryBase } from './base/repository.base.js';

@injectable()
export class ChatRepository
  extends RepositoryBase<ChatDocument>
  implements IChatRepository
{
  constructor(
    @inject(DiTokens.UserContext) user: UserContextModel,
    @inject(DiTokens.UserHeader) headers: UserHeaderModel,
  ) {
    super(ChatModel, user, headers);
  }

  async findByIdAndUser(
    chatId: string,
    userId: string,
  ): Promise<ChatDocument | null> {
    return this.find({ _id: chatId, userId }).first();
  }

  async listByUser(userId: string, limit = 50): Promise<ChatDocument[]> {
    return this.find({ userId })
      .orderBy({ updatedAt: -1 })
      .take(limit)
      .toArray();
  }

  async updateTitle(
    chatId: string,
    userId: string,
    title: string,
  ): Promise<ChatDocument | null> {
    return this.model
      .findOneAndUpdate(
        { _id: chatId, userId, ...this.activeFilter() },
        { $set: { title, updatedBy: this.getChangedByModel() } },
        { new: true },
      )
      .lean<ChatDocument>()
      .exec();
  }
}
