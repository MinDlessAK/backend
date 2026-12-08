export interface UserSafeDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  authProvider: 'local' | 'google' | 'both';
  plan: 'free' | 'pro';
  createdAt?: Date;
}

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResultDto extends AuthTokensDto {
  user: UserSafeDto;
  message?: string;
}

export interface RegisterRequestDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface GoogleLoginRequestDto {
  idToken?: string;
  accessToken?: string;
  code?: string;
  redirectUri?: string;
}

export interface GoogleProfileDto {
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string;
}

export interface RefreshRequestDto {
  refreshToken: string;
}

export interface LogoutRequestDto {
  refreshToken?: string;
}
