import mongoose from 'mongoose';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type {
  ChatMessageDto,
  ChatSummaryDto,
} from '../../../../models/chat/chat.dtos.js';
import { toChatSummaryDto } from '../../../../domain/documents/chat.document.js';
import { toChatMessageDto } from '../../../../domain/documents/message.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IChatRepository } from '../../../interfaces/chat-repository.interface.js';
import type { IMessageRepository } from '../../../interfaces/message-repository.interface.js';

export interface GetChatResult {
  chat: ChatSummaryDto;
  messages: ChatMessageDto[];
}

export class GetChatQuery implements IRequest<GetChatResult> {
  readonly __responseType?: GetChatResult;
  constructor(
    public readonly chatId: string,
    public readonly userId: string,
  ) {}
}

@injectable()
export class GetChatHandler implements IRequestHandler<GetChatQuery, GetChatResult> {
  constructor(
    @inject(DiTokens.ChatRepository) private readonly chats: IChatRepository,
    @inject(DiTokens.MessageRepository) private readonly messages: IMessageRepository,
  ) {}

  async handle(req: GetChatQuery): Promise<GetChatResult> {
    if (!mongoose.Types.ObjectId.isValid(req.chatId)) {
      throw new AppError('Invalid chat ID', 400, 'VALIDATION_ERROR');
    }

    const chat = await this.chats.findByIdAndUser(req.chatId, req.userId);
    if (!chat) {
      throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
    }

    const msgDocs = await this.messages.findByChatId(String(chat._id), 200);
    return {
      chat: toChatSummaryDto(chat),
      messages: msgDocs.map(toChatMessageDto),
    };
  }
}
