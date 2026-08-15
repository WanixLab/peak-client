import { appConfig } from '@/config';
import { setAuthToken, setTokenRefresher } from '@/services/apiClient';
import * as authService from '@/services/authService';
import type { AuthUserDto } from '@/models';
import type { User } from '@/redux/slices/authSlice';
import { clearSession, loadSession, saveTokens } from './authStorage';

/**
 * Glue between the stored session, the API client and Redux.
 *
 * `installAuthSession` is called once on mount (see `AuthInitializer`): it
 * hands the API client the current access token plus a refresher, so an
 * expired access token is renewed transparently on the first 401 instead of
 * bouncing the user to the login screen.
 */

/**
 * Map the backend's user payload onto the shape the UI uses.
 * The API doesn't return a role yet, so fall back to `auth.defaultRole`
 * (`app.config.json`) — drop the fallback once roles are on the response.
 */
export function toAppUser(dto: AuthUserDto): User {
  return {
    id: dto.id,
    name: dto.name,
    username: dto.username,
    email: dto.email,
    profile_url: dto.profile_url,
    must_change_password: dto.must_change_password,
    lastLoginAt: dto.lastLoginAt,
    userType: dto.userType,
    role: dto.role ?? appConfig.auth.defaultRole,
    roles: dto.roles,
  };
}

/** Point the API client at a token (or clear it on sign-out). */
export function applyAuthToken(token: string | null): void {
  setAuthToken(token);
}

/**
 * Install the token + refresh handling. `onExpired` runs when the session can
 * no longer be renewed, so the caller can clear Redux and redirect.
 */
export function installAuthSession(onExpired: () => void): void {
  applyAuthToken(loadSession()?.token ?? null);

  setTokenRefresher(async () => {
    const refreshToken = loadSession()?.refreshToken;
    if (!refreshToken) {
      onExpired();
      return null;
    }
    try {
      const tokens = await authService.refresh(refreshToken);
      saveTokens({ token: tokens.accessToken, refreshToken: tokens.refreshToken });
      applyAuthToken(tokens.accessToken);
      return tokens.accessToken;
    } catch {
      clearSession();
      applyAuthToken(null);
      onExpired();
      return null;
    }
  });
}
