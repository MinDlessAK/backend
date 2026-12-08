import mongoose from 'mongoose';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IChatRepository } from '../../../interfaces/chat-repository.interface.js';
import type { IMessageRepository } from '../../../interfaces/message-repository.interface.js';

export class DeleteChatCommand implements IRequest<{ message: string }> {
  readonly __responseType?: { message: string };
  constructor(
    public readonly chatId: string,
    public readonly userId: string,
  ) {}
}

@injectable()
export class DeleteChatHandler
  implements IRequestHandler<DeleteChatCommand, { message: string }>
{
  constructor(
    @inject(DiTokens.ChatRepository) private readonly chats: IChatRepository,
    @inject(DiTokens.MessageRepository) private readonly messages: IMessageRepository,
  ) {}

  async handle(req: DeleteChatCommand): Promise<{ message: string }> {
    if (!mongoose.Types.ObjectId.isValid(req.chatId)) {
      throw new AppError('Invalid chat ID', 400, 'VALIDATION_ERROR');
    }

    const existing = await this.chats.findByIdAndUser(req.chatId, req.userId);
    if (!existing) {
      throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
    }

    const deleted = await this.chats.deleteAsync(req.chatId);
    if (!deleted) {
      throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
    }

    await this.messages.deleteByChatId(req.chatId);
    return { message: 'Chat deleted' };
  }
}
