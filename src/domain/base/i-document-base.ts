import type { ChangedByModel } from '../individuals/changed-by.model.js';

export interface IDocumentBase {
  _id?: unknown;
  createdBy?: ChangedByModel;
  updatedBy?: ChangedByModel;
  isDeleted: boolean;
}
