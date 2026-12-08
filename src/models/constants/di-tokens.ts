export const DiTokens = {
  AppConfig: Symbol.for('AppConfig'),
  MongoConfig: Symbol.for('MongoConfig'),
  JwtConfig: Symbol.for('JwtConfig'),
  GeminiConfig: Symbol.for('GeminiConfig'),
  GoogleOAuthConfig: Symbol.for('GoogleOAuthConfig'),
  CorsConfig: Symbol.for('CorsConfig'),
  Mediator: Symbol.for('Mediator'),

  // Request-scoped user & audit context
  UserContext: Symbol.for('UserContext'),
  UserHeader: Symbol.for('UserHeader'),

  // Repositories
  UserRepository: Symbol.for('UserRepository'),
  RefreshTokenRepository: Symbol.for('RefreshTokenRepository'),
  ChatRepository: Symbol.for('ChatRepository'),
  MessageRepository: Symbol.for('MessageRepository'),

  // Services
  GeminiService: Symbol.for('GeminiService'),
  TokenService: Symbol.for('TokenService'),
  GoogleAuthService: Symbol.for('GoogleAuthService'),
} as const;
