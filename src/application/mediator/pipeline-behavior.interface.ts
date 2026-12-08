import type { IRequest } from './handler.interface.js';

export type RequestHandlerDelegate<TRes> = () => Promise<TRes>;

export interface IPipelineBehavior {
  handle<TRes>(
    request: IRequest<TRes>,
    next: RequestHandlerDelegate<TRes>,
  ): Promise<TRes>;
}

export const PIPELINE_BEHAVIOR_TOKEN = Symbol.for('PipelineBehavior');
