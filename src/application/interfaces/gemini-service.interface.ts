import type { HistoryTurnDto, ImageAttachmentDto } from '../../models/chat/chat.dtos.js';

export interface IGeminiService {
  resolveModel(requestedModel?: string): string;
  deriveChatTitle(message: string, images?: ImageAttachmentDto[]): string;
  generateReply(input: {
    history?: HistoryTurnDto[];
    message: string;
    images?: ImageAttachmentDto[];
    model?: string;
  }): Promise<{ text: string; model: string }>;
}
