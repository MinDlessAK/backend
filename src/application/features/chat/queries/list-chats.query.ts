import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import type { ChatSummaryDto } from '../../../../models/chat/chat.dtos.js';
import { toChatSummaryDto } from '../../../../domain/documents/chat.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IChatRepository } from '../../../interfaces/chat-repository.interface.js';

export class ListChatsQuery implements IRequest<ChatSummaryDto[]> {
  readonly __responseType?: ChatSummaryDto[];
  constructor(public readonly userId: string) {}
}

@injectable()
export class ListChatsHandler
  implements IRequestHandler<ListChatsQuery, ChatSummaryDto[]>
{
  constructor(
    @inject(DiTokens.ChatRepository) private readonly chats: IChatRepository,
  ) {}

  async handle(req: ListChatsQuery): Promise<ChatSummaryDto[]> {
    const docs = await this.chats.listByUser(req.userId, 50);
    return docs.map(toChatSummaryDto);
  }
}
