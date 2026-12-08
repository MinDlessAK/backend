import mongoose from 'mongoose';
import { inject, injectable } from 'tsyringe';
import { DiTokens } from '../../../../models/constants/di-tokens.js';
import { AppError } from '../../../../models/base/app-error.js';
import type {
  HistoryTurnDto,
  ImageAttachmentDto,
  SendMessageRequestDto,
  SendMessageResponseDto,
} from '../../../../models/chat/chat.dtos.js';
import { toChatSummaryDto } from '../../../../domain/documents/chat.document.js';
import { toChatMessageDto } from '../../../../domain/documents/message.document.js';
import type { IRequest, IRequestHandler } from '../../../mediator/handler.interface.js';
import type { IChatRepository } from '../../../interfaces/chat-repository.interface.js';
import type { IMessageRepository } from '../../../interfaces/message-repository.interface.js';
import type { IGeminiService } from '../../../interfaces/gemini-service.interface.js';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGES_PER_MESSAGE = 4;
const MAX_BASE64_LENGTH = 6 * 1024 * 1024;

function sanitizeImages(rawImages?: ImageAttachmentDto[]): ImageAttachmentDto[] {
  if (!Array.isArray(rawImages) || rawImages.length === 0) return [];
  if (rawImages.length > MAX_IMAGES_PER_MESSAGE) {
    throw new AppError(
      `Maximum ${MAX_IMAGES_PER_MESSAGE} images allowed per message`,
      400,
      'VALIDATION_ERROR',
    );
  }

  return rawImages.map((img, idx) => {
    if (!img || typeof img.dataBase64 !== 'string' || typeof img.mimeType !== 'string') {
      throw new AppError(`Invalid image format at index ${idx}`, 400, 'VALIDATION_ERROR');
    }
    const mimeType = img.mimeType.trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw new AppError(`Unsupported image type: ${mimeType}`, 400, 'VALIDATION_ERROR');
    }
    const cleanedBase64 = img.dataBase64.replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanedBase64 || cleanedBase64.length > MAX_BASE64_LENGTH) {
      throw new AppError('Image exceeds maximum allowed size (4MB)', 400, 'IMAGE_TOO_LARGE');
    }
    return { mimeType, dataBase64: cleanedBase64 };
  });
}

export class SendMessageCommand implements IRequest<SendMessageResponseDto> {
  readonly __responseType?: SendMessageResponseDto;
  constructor(
    public readonly userId: string | null,
    public readonly payload: SendMessageRequestDto,
  ) {}
}

@injectable()
export class SendMessageHandler
  implements IRequestHandler<SendMessageCommand, SendMessageResponseDto>
{
  constructor(
    @inject(DiTokens.ChatRepository) private readonly chats: IChatRepository,
    @inject(DiTokens.MessageRepository) private readonly messages: IMessageRepository,
    @inject(DiTokens.GeminiService) private readonly gemini: IGeminiService,
  ) {}

  async handle(req: SendMessageCommand): Promise<SendMessageResponseDto> {
    const messageText =
      typeof req.payload.message === 'string' ? req.payload.message.trim() : '';
    const images = sanitizeImages(req.payload.images);
    const requestedModel = this.gemini.resolveModel(req.payload.model);
    const isTemporary = Boolean(req.payload.isTemporary) || !req.userId;

    if (!messageText && images.length === 0) {
      throw new AppError(
        'Please enter a message or attach an image',
        400,
        'VALIDATION_ERROR',
      );
    }

    // Temporary mode (Guest or Logged-in Temporary Chat): ZERO database persistence
    if (isTemporary || !req.userId) {
      const clientHistory = Array.isArray(req.payload.history)
        ? req.payload.history.slice(-20)
        : [];
      const reply = await this.gemini.generateReply({
        history: clientHistory,
        message: messageText,
        images,
        model: requestedModel,
      });

      return {
        success: true,
        isTemporary: true,
        model: reply.model,
        reply: reply.text,
      };
    }

    // Persistent mode (Authenticated user, non-temporary)
    let chat = null;
    if (req.payload.chatId) {
      if (!mongoose.Types.ObjectId.isValid(req.payload.chatId)) {
        throw new AppError('Invalid chat ID', 400, 'VALIDATION_ERROR');
      }
      chat = await this.chats.findByIdAndUser(req.payload.chatId, req.userId);
      if (!chat) {
        throw new AppError('Chat not found', 404, 'CHAT_NOT_FOUND');
      }
    } else {
      chat = await this.chats.addAsync({
        userId: req.userId,
        title: this.gemini.deriveChatTitle(messageText, images),
        model: requestedModel,
        isDeleted: false,
      });
    }

    const priorDocs = await this.messages.findByChatId(String(chat._id), 30);
    const history: HistoryTurnDto[] = priorDocs.map((m) => ({
      role: m.role,
      text: m.text,
      images: m.images,
    }));

    const reply = await this.gemini.generateReply({
      history,
      message: messageText,
      images,
      model: requestedModel,
    });

    const userMessage = await this.messages.addAsync({
      chatId: String(chat._id),
      userId: req.userId,
      role: 'user',
      text: messageText,
      images,
      isDeleted: false,
    });

    const assistantMessage = await this.messages.addAsync({
      chatId: String(chat._id),
      userId: req.userId,
      role: 'model',
      text: reply.text,
      images: [],
      isDeleted: false,
    });

    chat.model = reply.model;
    chat.updatedAt = new Date();
    const savedChat = await this.chats.updateAsync(chat);

    return {
      success: true,
      isTemporary: false,
      model: reply.model,
      reply: reply.text,
      chat: toChatSummaryDto(savedChat),
      userMessage: toChatMessageDto(userMessage),
      assistantMessage: toChatMessageDto(assistantMessage),
    };
  }
}
