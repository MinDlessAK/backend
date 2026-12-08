import mongoose, { Schema, type Model } from 'mongoose';
import { DocumentBaseFields, DocumentBaseSchemaOptions } from '../base/document-base.js';
import type { IDocumentBase } from '../base/i-document-base.js';
import { DocumentName } from '../helper/document-name.decorator.js';

export interface RefreshTokenDocument extends IDocumentBase {
  userId: mongoose.Types.ObjectId | string;
  tokenHash: string;
  expiresAt: Date;
  revoked: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

@DocumentName('refreshtokens')
export class RefreshTokenEntity {}

const refreshTokenSchema = new Schema<RefreshTokenDocument>(
  {
    ...DocumentBaseFields,
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revoked: {
      type: Boolean,
      default: false,
    },
  },
  {
    ...DocumentBaseSchemaOptions,
    collection: 'refreshtokens',
  },
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel: Model<RefreshTokenDocument> =
  (mongoose.models.RefreshToken as Model<RefreshTokenDocument> | undefined) ??
  mongoose.model<RefreshTokenDocument>('RefreshToken', refreshTokenSchema);
