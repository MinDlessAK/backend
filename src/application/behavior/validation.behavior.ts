import { injectable } from 'tsyringe';
import type { IRequest } from '../mediator/handler.interface.js';
import type {
  IPipelineBehavior,
  RequestHandlerDelegate,
} from '../mediator/pipeline-behavior.interface.js';
import { ValidatorException } from '../exceptions/validator.exception.js';

export interface IValidatable {
  validate?(): void;
}

/**
 * Mirrors Equ-Email-Template ValidationBehavior — runs request-level
 * validation hooks before the Mediator invokes the feature handler.
 */
@injectable()
export class ValidationBehavior implements IPipelineBehavior {
  async handle<TRes>(
    request: IRequest<TRes>,
    next: RequestHandlerDelegate<TRes>,
  ): Promise<TRes> {
    if (!request || typeof request !== 'object') {
      throw new ValidatorException('Invalid request payload');
    }
    const validatable = request as IValidatable;
    if (typeof validatable.validate === 'function') {
      validatable.validate();
    }
    return next();
  }
}
