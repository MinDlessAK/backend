import mongoose, { Schema, type Model } from 'mongoose';
import { DocumentBaseFields, DocumentBaseSchemaOptions } from '../base/document-base.js';
import type { IDocumentBase } from '../base/i-document-base.js';
import { DocumentName } from '../helper/document-name.decorator.js';
import type { ChatSummaryDto } from '../../models/chat/chat.dtos.js';

export interface ChatDocument extends IDocumentBase {
  userId: mongoose.Types.ObjectId | string;
  title: string;
  model: string;
  createdAt?: Date;
  updatedAt?: Date;
}

@DocumentName('chats')
export class ChatEntity {}

const chatSchema = new Schema<ChatDocument>(
  {
    ...DocumentBaseFields,
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New chat',
      trim: true,
      maxlength: 120,
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
  },
  {
    ...DocumentBaseSchemaOptions,
    collection: 'chats',
  },
);

chatSchema.index({ userId: 1, updatedAt: -1 });

export function toChatSummaryDto(chat: ChatDocument): ChatSummaryDto {
  return {
    id: String(chat._id ?? ''),
    title: chat.title,
    model: chat.model,
    updatedAt: chat.updatedAt ?? new Date(),
    createdAt: chat.createdAt,
  };
}

export const ChatModel: Model<ChatDocument> =
  (mongoose.models.Chat as Model<ChatDocument> | undefined) ??
  mongoose.model<ChatDocument>('Chat', chatSchema);
