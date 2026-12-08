import { registerHandler } from '../../mediator/mediator.js';
import {
  SendMessageCommand,
  SendMessageHandler,
} from './commands/send-message.command.js';
import {
  RenameChatCommand,
  RenameChatHandler,
} from './commands/rename-chat.command.js';
import {
  DeleteChatCommand,
  DeleteChatHandler,
} from './commands/delete-chat.command.js';
import { ListChatsQuery, ListChatsHandler } from './queries/list-chats.query.js';
import { GetChatQuery, GetChatHandler } from './queries/get-chat.query.js';

registerHandler(SendMessageCommand, SendMessageHandler);
registerHandler(RenameChatCommand, RenameChatHandler);
registerHandler(DeleteChatCommand, DeleteChatHandler);
registerHandler(ListChatsQuery, ListChatsHandler);
registerHandler(GetChatQuery, GetChatHandler);
