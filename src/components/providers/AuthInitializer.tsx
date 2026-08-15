'use client';

import * as React from 'react';
import { useAppDispatch } from '@/redux/hooks';
import { fetchSession, logout, sessionRestored } from '@/redux/slices/authSlice';
import { installAuthSession } from '@/lib/authSession';
import { clearSession, loadSession } from '@/lib/authStorage';

/**
 * Restores a persisted session from localStorage into Redux on first mount and
 * wires the API client's bearer token + refresh handling, then marks auth as
 * hydrated so route guards can render.
 */
export default function AuthInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();

  React.useEffect(() => {
    // Session that can't be refreshed any more → drop it and let the guard
    // send the user back to the login page.
    installAuthSession(() => {
      clearSession();
      dispatch(logout());
    });
    const stored = loadSession();
    dispatch(sessionRestored(stored));

    // Confirm the restored session with the server (`GET /auth/me`) — refreshes
    // the user data and shows the session as its own request in Network.
    if (stored) dispatch(fetchSession());
  }, [dispatch]);

  return <>{children}</>;
}
