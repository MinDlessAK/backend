import { container, injectable, injectAll, type DependencyContainer } from 'tsyringe';
import {
  PIPELINE_BEHAVIOR_TOKEN,
  type IPipelineBehavior,
  type RequestHandlerDelegate,
} from './pipeline-behavior.interface.js';
import type {
  HandlerCtor,
  IMediator,
  IRequest,
  IRequestHandler,
  RequestCtor,
} from './handler.interface.js';

const HANDLER_REGISTRY = new Map<Function, Function>();

export function registerHandler<TReq extends IRequest<TRes>, TRes>(
  request: RequestCtor<TReq, TRes>,
  handler: HandlerCtor<TReq, TRes>,
): void {
  HANDLER_REGISTRY.set(request, handler);
}

@injectable()
export class Mediator implements IMediator {
  constructor(
    @injectAll(PIPELINE_BEHAVIOR_TOKEN)
    private readonly behaviors: IPipelineBehavior[] = [],
  ) {}

  async send<TRes>(
    request: IRequest<TRes>,
    scope?: DependencyContainer,
  ): Promise<TRes> {
    const ctor = (request as object).constructor;
    const handlerCtor = HANDLER_REGISTRY.get(ctor);
    if (!handlerCtor) {
      throw new Error(`No handler registered for ${ctor.name}`);
    }

    const targetContainer = scope ?? container;
    const handler = targetContainer.resolve(
      handlerCtor as never,
    ) as IRequestHandler<IRequest<TRes>, TRes>;

    const terminal: RequestHandlerDelegate<TRes> = () => handler.handle(request);
    const chain = this.behaviors.reduceRight<RequestHandlerDelegate<TRes>>(
      (next, behavior) => () => behavior.handle(request, next),
      terminal,
    );
    return chain();
  }
}
