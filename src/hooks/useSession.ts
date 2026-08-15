'use client';

import { useAppSelector } from '@/redux/hooks';
import type { SessionInfo } from '@/models';
import type { User } from '@/redux/slices/authSlice';

/**
 * Read the signed-in session from anywhere in the app.
 *
 * @example
 * const session = useSession();
 * if (!session.isAuthenticated) return null;
 * return <p>สวัสดี {session.username}</p>;
 *
 * `session.username` / `session.name` / `session.role` are the common fields
 * lifted to the top level; `session.user` is the whole user object and
 * `session.session` the server-side session metadata (id, expiry, ip, user
 * agent) as returned by `GET /auth/me`.
 */
export interface SessionView {
  /** True once the persisted session has been read on the client. */
  hydrated: boolean;
  isAuthenticated: boolean;
  user: User | null;
  id: string | null;
  username: string | null;
  name: string | null;
  role: string | null;
  roles: string[];
  /** Access token currently used for API calls. */
  token: string | null;
  /** Server-side session info — null until `GET /auth/me` has answered. */
  session: SessionInfo | null;
  /** When the session was last confirmed with the server (ISO string). */
  checkedAt: string | null;
}

export function useSession(): SessionView {
  const auth = useAppSelector((state) => state.auth);

  return {
    hydrated: auth.hydrated,
    isAuthenticated: auth.isAuthenticated,
    user: auth.user,
    id: auth.user?.id ?? null,
    username: auth.user?.username ?? null,
    name: auth.user?.name ?? null,
    role: auth.user?.role ?? null,
    roles: auth.user?.roles ?? (auth.user?.role ? [auth.user.role] : []),
    token: auth.token,
    session: auth.session,
    checkedAt: auth.sessionCheckedAt,
  };
}

export default useSession;
