import mongoose, { Schema, type Model } from 'mongoose';
import { DocumentBaseFields, DocumentBaseSchemaOptions } from '../base/document-base.js';
import type { IDocumentBase } from '../base/i-document-base.js';
import { DocumentName } from '../helper/document-name.decorator.js';
import type { UserSafeDto } from '../../models/auth/auth.dtos.js';

export interface UserDocument extends IDocumentBase {
  name: string;
  email: string;
  passwordHash?: string;
  googleId?: string;
  authProvider: 'local' | 'google' | 'both';
  avatarUrl: string;
  plan: 'free' | 'pro';
  createdAt?: Date;
  updatedAt?: Date;
}

@DocumentName('users')
export class UserEntity {}

const userSchema = new Schema<UserDocument>(
  {
    ...DocumentBaseFields,
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    plan: {
      type: String,
      enum: ['free', 'pro'],
      default: 'free',
    },
  },
  {
    ...DocumentBaseSchemaOptions,
    collection: 'users',
  },
);

export function toUserSafeDto(user: UserDocument): UserSafeDto {
  return {
    id: String(user._id ?? ''),
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || '',
    authProvider: user.authProvider || 'local',
    plan: user.plan,
    createdAt: user.createdAt,
  };
}

export const UserModel: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>('User', userSchema);
