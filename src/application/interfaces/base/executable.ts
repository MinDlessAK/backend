import type { FilterQuery, Model, ProjectionType, SortOrder } from 'mongoose';

/**
 * Thin fluent Mongoose query wrapper mirroring Equ-Email-Template Executable<T>.
 */
export class Executable<T> {
  constructor(
    private readonly model: Model<T>,
    private filter: FilterQuery<T> = {},
    private sort: Record<string, SortOrder> | null = null,
    private projection: ProjectionType<T> | null = null,
    private limitVal: number | null = null,
    private skipVal: number | null = null,
  ) {}

  where(predicate: FilterQuery<T>): Executable<T> {
    return new Executable<T>(
      this.model,
      { $and: [this.filter, predicate] } as FilterQuery<T>,
      this.sort,
      this.projection,
      this.limitVal,
      this.skipVal,
    );
  }

  orderBy(sort: Record<string, SortOrder>): Executable<T> {
    return new Executable<T>(
      this.model,
      this.filter,
      sort,
      this.projection,
      this.limitVal,
      this.skipVal,
    );
  }

  select(projection: ProjectionType<T>): Executable<T> {
    return new Executable<T>(
      this.model,
      this.filter,
      this.sort,
      projection,
      this.limitVal,
      this.skipVal,
    );
  }

  take(n: number): Executable<T> {
    return new Executable<T>(
      this.model,
      this.filter,
      this.sort,
      this.projection,
      n,
      this.skipVal,
    );
  }

  skip(n: number): Executable<T> {
    return new Executable<T>(
      this.model,
      this.filter,
      this.sort,
      this.projection,
      this.limitVal,
      n,
    );
  }

  async toArray(): Promise<T[]> {
    let q = this.model.find(this.filter, this.projection ?? undefined);
    if (this.sort) q = q.sort(this.sort);
    if (this.skipVal != null) q = q.skip(this.skipVal);
    if (this.limitVal != null) q = q.limit(this.limitVal);
    return q.lean<T[]>().exec();
  }

  async first(): Promise<T | null> {
    let q = this.model.findOne(this.filter, this.projection ?? undefined);
    if (this.sort) q = q.sort(this.sort);
    return q.lean<T>().exec();
  }

  async count(): Promise<number> {
    return this.model.countDocuments(this.filter).exec();
  }
}
