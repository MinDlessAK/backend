export interface MongoConfig {
  connectionString: string;
}

export interface JwtConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
}

export interface GeminiConfig {
  apiKey: string;
  defaultModel: string;
}

export interface GoogleOAuthConfig {
  webClientId: string;
  webClientSecret: string;
  androidClientId: string;
}

export interface CorsConfig {
  origin: string;
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  trustProxy: number;
  mongo: MongoConfig;
  jwt: JwtConfig;
  gemini: GeminiConfig;
  googleOAuth: GoogleOAuthConfig;
  cors: CorsConfig;
}
