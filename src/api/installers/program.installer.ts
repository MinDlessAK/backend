import { container } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type { AppConfig } from '../../models/base/app.config.js';
import {
  UserContextModel,
  UserHeaderModel,
} from '../../models/base/user-context.model.js';

/**
 * Mirrors Equ-Email-Template ProgramInstaller — registers strongly-typed
 * config sections and fallback system UserContext/UserHeader into DI.
 */
export const ProgramInstaller = {
  install(config: AppConfig): void {
    container.registerInstance(DiTokens.AppConfig, config);
    container.registerInstance(DiTokens.MongoConfig, config.mongo);
    container.registerInstance(DiTokens.JwtConfig, config.jwt);
    container.registerInstance(DiTokens.GeminiConfig, config.gemini);
    container.registerInstance(DiTokens.GoogleOAuthConfig, config.googleOAuth);
    container.registerInstance(DiTokens.CorsConfig, config.cors);

    container.registerInstance(DiTokens.UserContext, new UserContextModel());
    container.registerInstance(DiTokens.UserHeader, new UserHeaderModel());
  },
};
