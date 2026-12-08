import mongoose from 'mongoose';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type { ChatSummaryDto } from '../../../../models/chat/chat.dtos.js';
import { toChatSummaryDto } from '../../../../domain/documents/chat.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IChatRepository } from '../../../interfaces/chat-repository.interface.js';

export class RenameChatCommand implements IRequest<ChatSummaryDto> {
  readonly __responseType?: ChatSummaryDto;
  constructor(
    public readonly chatId: string,
    public readonly userId: string,
    public readonly title: string,
  ) {}
}

@injectable()
export class RenameChatHandler
  implements IRequestHandler<RenameChatCommand, ChatSummaryDto>
{
  constructor(
    @inject(DiTokens.ChatRepository) private readonly chats: IChatRepository,
  ) {}

  async handle(req: RenameChatCommand): Promise<ChatSummaryDto> {
    const trimmed = req.title.trim();
    if (!mongoose.Types.ObjectId.isValid(req.chatId)) {
      throw new AppError('Invalid chat ID', 400, 'VALIDATION_ERROR');
    }
    if (!trimmed || trimmed.length > 120) {
      throw new AppError(
        'Title must be between 1 and 120 characters',
        400,
        'VALIDATION_ERROR',
      );
    }

    const chat = await this.chats.updateTitle(req.chatId, req.userId, trimmed);
    if (!chat) {
      throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
    }

    return toChatSummaryDto(chat);
  }
}
