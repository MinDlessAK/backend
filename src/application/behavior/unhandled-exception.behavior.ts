import { injectable } from 'tsyringe';
import type { IRequest } from '../mediator/handler.interface.js';
import type {
  IPipelineBehavior,
  RequestHandlerDelegate,
} from '../mediator/pipeline-behavior.interface.js';

@injectable()
export class UnhandledExceptionBehavior implements IPipelineBehavior {
  async handle<TRes>(
    request: IRequest<TRes>,
    next: RequestHandlerDelegate<TRes>,
  ): Promise<TRes> {
    try {
      return await next();
    } catch (err) {
      const name = (request as object).constructor?.name ?? 'UnknownRequest';
      if (err instanceof Error && !('statusCode' in err)) {
        console.error(`[Mediator] Unhandled error in ${name}:`, err);
      }
      throw err;
    }
  }
}
