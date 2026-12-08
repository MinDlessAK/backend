import { registerHandler } from '../../mediator/mediator.js';
import {
  RegisterUserCommand,
  RegisterUserHandler,
} from './commands/register-user.command.js';
import {
  LoginUserCommand,
  LoginUserHandler,
} from './commands/login-user.command.js';
import {
  RefreshSessionCommand,
  RefreshSessionHandler,
} from './commands/refresh-session.command.js';
import {
  LogoutUserCommand,
  LogoutUserHandler,
} from './commands/logout-user.command.js';
import {
  GoogleLoginCommand,
  GoogleLoginHandler,
} from './commands/google-login.command.js';

registerHandler(RegisterUserCommand, RegisterUserHandler);
registerHandler(LoginUserCommand, LoginUserHandler);
registerHandler(RefreshSessionCommand, RefreshSessionHandler);
registerHandler(LogoutUserCommand, LogoutUserHandler);
registerHandler(GoogleLoginCommand, GoogleLoginHandler);
