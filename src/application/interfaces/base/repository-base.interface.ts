import type { FilterQuery } from 'mongoose';
import type { ChangedByModel } from '../../../domain/individuals/changed-by.model.js';
import type { Executable } from './executable.js';

export interface IRepositoryBase<TDocument> {
  generateId(): string;
  addAsync(document: TDocument): Promise<TDocument>;
  updateAsync(document: TDocument): Promise<TDocument>;
  deleteAsync(id: string): Promise<boolean>;
  deleteDocumentAsync(document: TDocument): Promise<boolean>;
  hardDeleteAsync(id: string): Promise<boolean>;

  getAll(includeDeleted?: boolean): Executable<TDocument>;
  getById(id: string, includeDeleted?: boolean): Executable<TDocument>;
  find(predicate: FilterQuery<TDocument>, includeDeleted?: boolean): Executable<TDocument>;

  getChangedByModel(): ChangedByModel;
}
