import type { Connection } from 'mongoose';
import { UserModel } from '../domain/documents/user.document.js';
import { RefreshTokenModel } from '../domain/documents/refresh-token.document.js';
import { ChatModel } from '../domain/documents/chat.document.js';
import { MessageModel } from '../domain/documents/message.document.js';

/**
 * Mirrors Equ-Email-Template MongoIndexSetup — ensures schema indexes
 * exist on startup before serving requests.
 */
export const MongoIndexSetup = {
  async ensureIndexes(_connection: Connection): Promise<void> {
    await Promise.all([
      UserModel.createIndexes(),
      RefreshTokenModel.createIndexes(),
      ChatModel.createIndexes(),
      MessageModel.createIndexes(),
    ]);
  },
};
