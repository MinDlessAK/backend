import { Router, type Response, type NextFunction } from 'express';
import { container } from 'tsyringe';
import { DiTokens } from '../../models/constants/di-tokens.js';
import type { Mediator } from '../../application/mediator/mediator.js';
import { SendMessageCommand } from '../../application/features/chat/commands/send-message.command.js';
import { RenameChatCommand } from '../../application/features/chat/commands/rename-chat.command.js';
import { DeleteChatCommand } from '../../application/features/chat/commands/delete-chat.command.js';
import { ListChatsQuery } from '../../application/features/chat/queries/list-chats.query.js';
import { GetChatQuery } from '../../application/features/chat/queries/get-chat.query.js';
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.js';

export function createChatRouter(): Router {
  const router = Router();

  const getMediator = (): Mediator =>
    container.resolve<Mediator>(DiTokens.Mediator);

  router.post(
    '/chat/send',
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const userId = req.user ? String(req.user._id) : null;
        const result = await getMediator().send(
          new SendMessageCommand(userId, req.body),
          req.scope,
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    '/chats',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const chats = await getMediator().send(
          new ListChatsQuery(String(req.user!._id)),
          req.scope,
        );
        res.status(200).json({ success: true, chats });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    '/chats/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new GetChatQuery(req.params.id, String(req.user!._id)),
          req.scope,
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch(
    '/chats/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const title = typeof req.body.title === 'string' ? req.body.title : '';
        const chat = await getMediator().send(
          new RenameChatCommand(req.params.id, String(req.user!._id), title),
          req.scope,
        );
        res.status(200).json({ success: true, chat });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    '/chats/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await getMediator().send(
          new DeleteChatCommand(req.params.id, String(req.user!._id)),
          req.scope,
        );
        res.status(200).json({ success: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
