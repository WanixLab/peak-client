import type { UserPermissionDto } from '@/models';

/**
 * Last `GET /group-permission/me` result for this browser tab. Every protected
 * page waits for permissions before it mounts, so a reload renders from this
 * copy at once while the fresh result loads in the background. Session storage
 * only: it dies with the tab and is cleared on logout. The server still checks
 * every API call; this only decides which menus and pages render.
 */
const KEY = 'peak.permission';

export function readCachedPermission(userId: string): UserPermissionDto | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const cached = raw ? (JSON.parse(raw) as UserPermissionDto) : null;
    return cached?.user_id === userId ? cached : null;
  } catch {
    return null;
  }
}

export function writeCachedPermission(permission: UserPermissionDto): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(permission));
  } catch {
    // Storage full or blocked — the next load just waits for the API.
  }
}

export function clearCachedPermission(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
