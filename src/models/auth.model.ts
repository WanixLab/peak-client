/**
 * Authentication contracts — the request/response shapes of `/auth/*`.
 * Consumed by `services/authService` and the auth slice.
 */

export interface LoginRequest {
  /** Username *or* email — the backend accepts either. */
  identifier: string;
  password: string;
  rememberMe?: boolean;
}

/** The user object returned by `/auth/login`. */
export interface AuthUserDto {
  id: string;
  username: string;
  name: string;
  email: string;
  /** Not sent by the backend yet; kept optional for when it is. */
  role?: string;
  roles?: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Session lifetime in seconds. */
  expiresIn: number;
}

export interface LoginResult extends AuthTokens {
  user: AuthUserDto;
}

/** The active session as reported by `GET /auth/me`. */
export interface SessionInfo {
  id: string;
  issuedAt: string;
  expiresAt: string;
  /** Seconds left before the session expires. */
  expiresInSec: number;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface SessionUserDto extends AuthUserDto {
  lastLoginAt: string | null;
}

/** Payload of `GET /auth/me`. */
export interface MeResult {
  user: SessionUserDto;
  session: SessionInfo;
}
