import { Types, type FilterQuery, type Model } from 'mongoose';
import { inject } from 'tsyringe';
import { DiTokens } from '../../../models/constants/di-tokens.js';
import type {
  UserContextModel,
  UserHeaderModel,
} from '../../../models/base/user-context.model.js';
import type { ChangedByModel } from '../../../domain/individuals/changed-by.model.js';
import type { IDocumentBase } from '../../../domain/base/i-document-base.js';
import type { IRepositoryBase } from '../../../application/interfaces/base/repository-base.interface.js';
import { Executable } from '../../../application/interfaces/base/executable.js';
import { ValidatorException } from '../../../application/exceptions/validator.exception.js';

/**
 * Mirrors Equ-Email-Template Infrastructure.Repositories.Base.RepositoryBase.
 * Subclasses pass their Mongoose Model via super(). User/audit context is
 * injected from the DI container (system context or per-request child scope).
 */
export abstract class RepositoryBase<TDocument extends IDocumentBase>
  implements IRepositoryBase<TDocument>
{
  protected readonly user: UserContextModel;
  protected readonly headers: UserHeaderModel;
  protected readonly changedById: string;
  protected readonly changedByName: string;
  protected readonly changedByEmail: string;

  protected constructor(
    protected readonly model: Model<TDocument>,
    @inject(DiTokens.UserContext) user: UserContextModel,
    @inject(DiTokens.UserHeader) headers: UserHeaderModel,
  ) {
    this.user = user;
    this.headers = headers;
    this.changedById = user.Id ?? 'SYSTEM';
    this.changedByName = user.Name ?? 'System';
    this.changedByEmail = user.Email ?? 'system@gemini-clone.local';
  }

  protected activeFilter(): FilterQuery<TDocument> {
    return { isDeleted: { $ne: true } } as FilterQuery<TDocument>;
  }

  generateId(): string {
    return new Types.ObjectId().toString();
  }

  getChangedByModel(): ChangedByModel {
    return {
      changedById: this.changedById,
      changedByName: this.changedByName,
      changedByEmail: this.changedByEmail,
      changedDate: new Date(),
    };
  }

  async addAsync(document: TDocument): Promise<TDocument> {
    try {
      if (!document) throw new Error('Entity is null');
      if (!document._id) document._id = new Types.ObjectId();
      document.createdBy ??= this.getChangedByModel();
      document.isDeleted = false;
      const created = await this.model.create(document);
      return created.toObject() as TDocument;
    } catch (err) {
      throw new ValidatorException((err as Error).message);
    }
  }

  async updateAsync(document: TDocument): Promise<TDocument> {
    try {
      if (!document) throw new Error('Entity is null');
      if (!document._id) throw new Error('Id is null');
      document.updatedBy = this.getChangedByModel();
      const result = await this.model
        .replaceOne({ _id: document._id } as FilterQuery<TDocument>, document)
        .exec();
      if (result.matchedCount === 0) throw new Error('Document not found');
      return document;
    } catch (err) {
      throw new ValidatorException((err as Error).message);
    }
  }

  async deleteAsync(id: string): Promise<boolean> {
    try {
      if (!id) throw new Error('Id is null');
      const result = await this.model
        .updateOne(
          { _id: id, ...this.activeFilter() } as FilterQuery<TDocument>,
          { $set: { isDeleted: true, updatedBy: this.getChangedByModel() } },
        )
        .exec();
      return result.matchedCount > 0;
    } catch (err) {
      throw new ValidatorException((err as Error).message);
    }
  }

  deleteDocumentAsync(document: TDocument): Promise<boolean> {
    if (!document?._id) throw new ValidatorException('Invalid document');
    return this.deleteAsync(String(document._id));
  }

  async hardDeleteAsync(id: string): Promise<boolean> {
    try {
      if (!id) throw new Error('Id is null');
      const result = await this.model
        .deleteOne({ _id: id } as FilterQuery<TDocument>)
        .exec();
      return result.deletedCount > 0;
    } catch (err) {
      throw new ValidatorException((err as Error).message);
    }
  }

  getAll(includeDeleted = false): Executable<TDocument> {
    const filter: FilterQuery<TDocument> = includeDeleted
      ? {}
      : this.activeFilter();
    return new Executable<TDocument>(this.model, filter);
  }

  getById(id: string, includeDeleted = false): Executable<TDocument> {
    const base: FilterQuery<TDocument> = { _id: id } as FilterQuery<TDocument>;
    const filter: FilterQuery<TDocument> = includeDeleted
      ? base
      : ({ ...base, ...this.activeFilter() } as FilterQuery<TDocument>);
    return new Executable<TDocument>(this.model, filter);
  }

  find(
    predicate: FilterQuery<TDocument>,
    includeDeleted = false,
  ): Executable<TDocument> {
    const filter: FilterQuery<TDocument> = includeDeleted
      ? predicate
      : ({ ...predicate, ...this.activeFilter() } as FilterQuery<TDocument>);
    return new Executable<TDocument>(this.model, filter);
  }
}
