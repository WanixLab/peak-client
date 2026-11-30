import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { ApiError } from '@/services/apiClient';
import * as authService from '@/services/authService';
import type { LoginRequest, MeResult, RefDto, SessionInfo } from '@/models';
import { applyAuthToken, toAppUser } from '@/lib/authSession';
import { clearSession, saveSession } from '@/lib/authStorage';
import { clearCachedPermission } from '@/lib/permissionCache';

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  profile_url?: string | null;
  must_change_password?: boolean;
  lastLoginAt?: string | null;
  userType?: RefDto;
  /** Primary role — drives the sidebar and the default home view. */
  role: string;
  /**
   * Every permission/role this user holds (from their group permission). When
   * present with more than one entry, the home page offers a view switcher so
   * the user can look at the app through each of their roles.
   */
  roles?: string[];
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  /** Server-side session metadata from `GET /auth/me` (id, expiry, ip, …). */
  session: SessionInfo | null;
  /** When the session was last confirmed with the server (ISO string). */
  sessionCheckedAt: string | null;
  isAuthenticated: boolean;
  status: 'idle' | 'loading' | 'failed';
  error: string | null;
  /** True once the session has been restored from storage on the client. */
  hydrated: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  session: null,
  sessionCheckedAt: null,
  isAuthenticated: false,
  status: 'idle',
  error: null,
  hydrated: false,
};

export interface Session {
  user: User;
  token: string;
  refreshToken?: string;
}

function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}

/**
 * Sign in against `POST /auth/login`, then persist the session (cookies — see
 * `lib/authStorage`) so a page reload keeps the user logged in, and point the
 * API client at the new token.
 */
/** `LoginRequest`, or `{ devUserId }` for the dev-only login-as (`/login-dev`). */
export type LoginInput = LoginRequest | { devUserId: string; rememberMe?: boolean };

export const loginUser = createAsyncThunk<Session, LoginInput, { rejectValue: string }>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const result = 'devUserId' in credentials
        ? await authService.devLogin(credentials.devUserId)
        : await authService.login(credentials);
      const session: Session = {
        user: toAppUser(result.user),
        token: result.accessToken,
        refreshToken: result.refreshToken,
      };
      // Without "remember me" these are session cookies — gone with the browser.
      saveSession(session, {
        rememberMe: credentials.rememberMe,
        expiresIn: result.expiresIn,
      });
      applyAuthToken(session.token);
      return session;
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

/**
 * Confirm the session with the server (`GET /auth/me`) and refresh the user
 * data held in the store. Dispatched right after login and on app start, so
 * the session is always visible as a request/response in DevTools → Network.
 */
export const fetchSession = createAsyncThunk<MeResult, void, { rejectValue: string }>(
  'auth/fetchSession',
  async (_, { rejectWithValue }) => {
    try {
      return await authService.me();
    } catch (err) {
      return rejectWithValue(messageOf(err));
    }
  },
);

/**
 * Sign out: revoke the server-side session, then clear local state either way
 * (a failed call must not strand the user in a half-logged-in UI).
 */
export const logoutUser = createAsyncThunk<void, void>('auth/logout', async () => {
  try {
    await authService.logout();
  } catch {
    // Already expired or offline — the local sign-out below still applies.
  } finally {
    clearSession();
    clearCachedPermission();
    applyAuthToken(null);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart(state) {
      state.status = 'loading';
      state.error = null;
    },
    loginSuccess(state, action: PayloadAction<Session>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.refreshToken = action.payload.refreshToken ?? null;
      state.isAuthenticated = true;
      state.status = 'idle';
      state.error = null;
    },
    loginFailure(state, action: PayloadAction<string>) {
      state.status = 'failed';
      state.error = action.payload;
      state.isAuthenticated = false;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.session = null;
      state.sessionCheckedAt = null;
      state.isAuthenticated = false;
      state.status = 'idle';
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
      if (state.status === 'failed') state.status = 'idle';
    },
    /**
     * Restore (or clear) the session from persisted storage. Always marks the
     * auth state as hydrated so route guards can stop showing a loader.
     */
    sessionRestored(state, action: PayloadAction<Session | null>) {
      if (action.payload) {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken ?? null;
        state.isAuthenticated = true;
      }
      state.hydrated = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken ?? null;
        state.isAuthenticated = true;
        state.status = 'idle';
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Unable to sign in';
        state.isAuthenticated = false;
      })
      // Session confirmed by the server — keep the freshest user data.
      .addCase(fetchSession.fulfilled, (state, action) => {
        state.session = action.payload.session;
        state.sessionCheckedAt = new Date().toISOString();
        if (state.user) {
          state.user.name = action.payload.user.name;
          state.user.username = action.payload.user.username;
          state.user.email = action.payload.user.email;
          state.user.profile_url = action.payload.user.profile_url;
          state.user.must_change_password = action.payload.user.must_change_password;
          state.user.lastLoginAt = action.payload.user.lastLoginAt;
          state.user.userType = action.payload.user.userType;
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.session = null;
        state.sessionCheckedAt = null;
        state.isAuthenticated = false;
        state.status = 'idle';
        state.error = null;
      });
  },
});

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
  clearAuthError,
  sessionRestored,
} = authSlice.actions;
export default authSlice.reducer;
