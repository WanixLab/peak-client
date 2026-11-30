import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  AuthTokens,
  AuthUserDto,
  ChangePasswordInput,
  LoginRequest,
  LoginResult,
  MeResult,
  UpdateProfileInput,
} from '@/models';

/**
 * Authentication service — talks to the PEAK backend (`/auth/*`).
 *
 * Every backend response is wrapped in the same envelope
 * (`{ success, message, timestamp, data }`), so each function unwraps `data`
 * and returns the payload the rest of the app cares about. Errors surface as
 * `ApiError` with the backend's `message` (e.g. "Invalid credentials").
 *
 * The request/response types live in `@/models` (see `models/auth.model.ts`).
 */

/** POST /auth/login — 401 on bad credentials, 403 when the account is locked. */
export async function login(input: LoginRequest): Promise<LoginResult> {
  const res = await apiClient.post<ApiEnvelope<LoginResult>>(
    '/auth/login',
    { rememberMe: false, ...input },
    { skipAuth: true },
  );
  return res.data;
}


export interface DevUserDto {
  id: string;
  username: string;
  name: string;
  email: string;
  profile_url: string | null;
  status: string | null;
}

/** GET /auth/dev/users — dev only (404 in production). */
export async function devListUsers(): Promise<DevUserDto[]> {
  const res = await apiClient.get<ApiEnvelope<DevUserDto[]>>('/auth/dev/users', { skipAuth: true });
  return res.data;
}

/** POST /auth/dev/login/:userId — dev only, signs in as any user without a password. */
export async function devLogin(userId: string): Promise<LoginResult> {
  const res = await apiClient.post<ApiEnvelope<LoginResult>>(
    `/auth/dev/login/${encodeURIComponent(userId)}`,
    {},
    { skipAuth: true },
  );
  return res.data;
}

/**
 * GET /auth/me — the session behind the current access token (user + session
 * window). Called after login and on app start, which also makes the session
 * visible as its own request/response in DevTools → Network.
 */
export async function me(): Promise<MeResult> {
  const res = await apiClient.get<ApiEnvelope<MeResult>>('/auth/me');
  return res.data;
}

/** PATCH /auth/me — update only the signed-in user's editable profile fields. */
export async function updateProfile(input: UpdateProfileInput): Promise<AuthUserDto> {
  const res = await apiClient.patch<ApiEnvelope<AuthUserDto>>('/auth/me', input);
  return res.data;
}

/** POST /auth/change-password — verifies the current password before changing it. */
export function changePassword(input: ChangePasswordInput): Promise<void> {
  return apiClient.post<void>('/auth/change-password', input);
}

/** POST /auth/forgot-password — always 204; emails a reset link when the account exists. */
export function forgotPassword(identifier: string): Promise<void> {
  return apiClient.post<void>('/auth/forgot-password', { identifier }, { skipAuth: true });
}

/** POST /auth/reset-password — 400 when the link is invalid, used or expired. */
export function resetPassword(token: string, newPassword: string): Promise<void> {
  return apiClient.post<void>(
    '/auth/reset-password',
    { token, newPassword },
    { skipAuth: true },
  );
}

/** POST /auth/refresh — rotates the refresh token and issues a new pair. */
export async function refresh(refreshToken: string): Promise<AuthTokens> {
  const res = await apiClient.post<ApiEnvelope<AuthTokens>>(
    '/auth/refresh',
    { refreshToken },
    { skipAuth: true },
  );
  return res.data;
}

/** POST /auth/logout — revokes every active session of the current user. */
export function logout(): Promise<void> {
  return apiClient.post<void>('/auth/logout');
}
