import mongoose from 'mongoose';
import { container } from 'tsyringe';
import { DiTokens } from '../models/constants/di-tokens.js';
import { MongoIndexSetup } from './mongo-index-setup.js';
import { UserRepository } from './repositories/user.repository.js';
import { RefreshTokenRepository } from './repositories/refresh-token.repository.js';
import { ChatRepository } from './repositories/chat.repository.js';
import { MessageRepository } from './repositories/message.repository.js';
import { TokenService } from './services/token.service.js';
import { GeminiService } from './services/gemini.service.js';
import { GoogleAuthService } from './services/google-auth.service.js';

/**
 * Mirrors Equ-Email-Template InfrastructureInstaller — registers concrete
 * MongoDB repositories (extending RepositoryBase) and external services,
 * and ensures collection indexes are ready.
 */
export const InfrastructureInstaller = {
  async install(): Promise<void> {
    container.register(DiTokens.UserRepository, { useClass: UserRepository });
    container.register(DiTokens.RefreshTokenRepository, {
      useClass: RefreshTokenRepository,
    });
    container.register(DiTokens.ChatRepository, { useClass: ChatRepository });
    container.register(DiTokens.MessageRepository, {
      useClass: MessageRepository,
    });

    container.registerSingleton(DiTokens.TokenService, TokenService);
    container.registerSingleton(DiTokens.GeminiService, GeminiService);
    container.registerSingleton(DiTokens.GoogleAuthService, GoogleAuthService);

    if (mongoose.connection.readyState === 1) {
      await MongoIndexSetup.ensureIndexes(mongoose.connection);
    }
  },
};
