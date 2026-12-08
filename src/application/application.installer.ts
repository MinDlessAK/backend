import { container } from 'tsyringe';
import { DiTokens } from '../models/constants/di-tokens.js';
import { Mediator } from './mediator/mediator.js';
import { PIPELINE_BEHAVIOR_TOKEN } from './mediator/pipeline-behavior.interface.js';
import { UnhandledExceptionBehavior } from './behavior/unhandled-exception.behavior.js';
import { ValidationBehavior } from './behavior/validation.behavior.js';
import './features/auth/index.js';
import './features/chat/index.js';

/**
 * Mirrors Equ-Email-Template ApplicationInstaller — wires the Mediator,
 * pipeline behaviors (in execution order), and all Auth & Chat feature handlers.
 */
export const ApplicationInstaller = {
  install(): void {
    container.register(PIPELINE_BEHAVIOR_TOKEN, {
      useClass: UnhandledExceptionBehavior,
    });
    container.register(PIPELINE_BEHAVIOR_TOKEN, {
      useClass: ValidationBehavior,
    });
    container.registerSingleton(DiTokens.Mediator, Mediator);
  },
};
