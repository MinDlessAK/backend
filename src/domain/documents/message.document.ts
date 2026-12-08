import mongoose, { Schema, type Model } from 'mongoose';
import { DocumentBaseFields, DocumentBaseSchemaOptions } from '../base/document-base.js';
import type { IDocumentBase } from '../base/i-document-base.js';
import { DocumentName } from '../helper/document-name.decorator.js';
import type {
  ChatMessageDto,
  ImageAttachmentDto,
} from '../../models/chat/chat.dtos.js';

export interface MessageDocument extends IDocumentBase {
  chatId: mongoose.Types.ObjectId | string;
  userId: mongoose.Types.ObjectId | string;
  role: 'user' | 'model';
  text: string;
  images: ImageAttachmentDto[];
  createdAt?: Date;
  updatedAt?: Date;
}

@DocumentName('messages')
export class MessageEntity {}

const imagePartSchema = new Schema<ImageAttachmentDto>(
  {
    mimeType: { type: String, required: true },
    dataBase64: { type: String, required: true },
  },
  { _id: false },
);

const messageSchema = new Schema<MessageDocument>(
  {
    ...DocumentBaseFields,
    chatId: {
      type: Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'model'],
      required: true,
    },
    text: {
      type: String,
      default: '',
    },
    images: {
      type: [imagePartSchema],
      default: [],
    },
  },
  {
    ...DocumentBaseSchemaOptions,
    collection: 'messages',
  },
);

messageSchema.index({ chatId: 1, createdAt: 1 });

export function toChatMessageDto(msg: MessageDocument): ChatMessageDto {
  return {
    id: String(msg._id ?? ''),
    role: msg.role,
    text: msg.text,
    images: msg.images ?? [],
    createdAt: msg.createdAt ?? new Date(),
  };
}

export const MessageModel: Model<MessageDocument> =
  (mongoose.models.Message as Model<MessageDocument> | undefined) ??
  mongoose.model<MessageDocument>('Message', messageSchema);
