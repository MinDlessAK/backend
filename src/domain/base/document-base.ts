import { type SchemaDefinition } from 'mongoose';
import { ChangedBySchema } from '../individuals/changed-by.model.js';
import type { IDocumentBase } from './i-document-base.js';

/**
 * Schema fragment shared by every write-side document.
 * Mirrors Equ-Email-Template DocumentBaseFields.
 */
export const DocumentBaseFields: SchemaDefinition = {
  createdBy: { type: ChangedBySchema, required: false },
  updatedBy: { type: ChangedBySchema, required: false },
  isDeleted: { type: Boolean, required: true, default: false, index: true },
};

export const DocumentBaseSchemaOptions = {
  versionKey: false,
  timestamps: true,
} as const;

export type { IDocumentBase };
