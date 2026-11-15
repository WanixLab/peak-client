'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import RefreshIcon from '@mui/icons-material/Refresh';
import ErrorScreen from '@/components/common/ErrorScreen';
import { appConfig, resolveIcon, type MenuItem } from '@/config';
import { ACTIVE_STATUS_CODE, type UserMenuNodeDto, type UserPermissionDto } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { logoutUser } from '@/redux/slices/authSlice';
import { ApiError, PERMISSION_STALE_EVENT } from '@/services/apiClient';
import * as groupPermissionService from '@/services/groupPermissionService';
import { readCachedPermission, writeCachedPermission } from '@/lib/permissionCache';
import {
  findPermissionFallbackPath,
  normalizeMenuPath,
  isSystemManager,
  resolvePagePermission,
} from './menuPermissionAccess';

interface MenuPermissionContextValue {
  items: MenuItem[];
  permission: UserPermissionDto;
}

const MenuPermissionContext = React.createContext<MenuPermissionContextValue | null>(null);
// Routes available to every authenticated user even though they are not part
// of the API-driven sidebar permission tree.
const AUTHENTICATED_UTILITY_PATHS = new Set([
  '/profile',
  '/support',
  '/system-updates',
  '/notifications',
  '/settings/notification-settings',
  '/error',
]);

function toMenuItem(node: UserMenuNodeDto): MenuItem {
  return {
    id: node.id,
    title: node.name,
    path: normalizeMenuPath(node.path) ?? undefined,
    icon: resolveIcon(node.icon),
    children: node.children.map(toMenuItem),
  };
}

function messageOf(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'โหลดเมนูสิทธิ์ไม่สำเร็จ';
}

export function useMenuPermission(): MenuPermissionContextValue {
  const context = React.useContext(MenuPermissionContext);
  if (!context) {
    throw new Error('useMenuPermission must be used inside MenuPermission');
  }
  return context;
}

function PermissionLoadError({
  detail,
  loggingOut,
  onRetry,
  onLogout,
}: {
  detail: string;
  loggingOut: boolean;
  onRetry: () => void;
  onLogout: () => void;
}) {
  return (
    <ErrorScreen
      code="500"
      title="โหลดสิทธิ์การใช้งานไม่สำเร็จ"
      description="ระบบยังไม่สามารถตรวจสอบเมนูและสิทธิ์ของบัญชีนี้ได้ อาจเกิดจากการเชื่อมต่อชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง"
      detail={detail}
      actions={
        <>
          <Button
            size="large"
            variant="contained"
            startIcon={<RefreshIcon />}
            onClick={onRetry}
          >
            ลองโหลดสิทธิ์อีกครั้ง
          </Button>
          <Button
            size="large"
            variant="outlined"
            color="error"
            startIcon={
              loggingOut ? <CircularProgress size={18} color="inherit" /> : <LogoutIcon />
            }
            disabled={loggingOut}
            onClick={onLogout}
          >
            {loggingOut ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}
          </Button>
        </>
      }
    />
  );
}


/**
 * Loads the signed-in user's effective menu tree before the protected app shell
 * is shown. The backend already excludes non-ACTIVE groups; the status check
 * here is deliberately fail-closed so unexpected group data never renders a
 * menu. The current pathname and its required VIEW/MANAGE action are checked
 * before any protected page content is mounted.
 */
export default function MenuPermission({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const [permission, setPermission] = React.useState<UserPermissionDto | null>(null);
  const [error, setError] = React.useState<{
    userId: string;
    retry: number;
    message: string;
  } | null>(null);
  const [retry, setRetry] = React.useState(0);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = React.useCallback(async () => {
    setLoggingOut(true);
    await dispatch(logoutUser());
    router.replace(appConfig.routes.login);
  }, [dispatch, router]);

  // API ตอบ 403 → สิทธิ์ที่ถืออยู่อาจเก่า: โหลดใหม่ (เว้นระยะกันยิงรัว)
  React.useEffect(() => {
    let last = 0;
    const onStale = () => {
      const now = Date.now();
      if (now - last < 5000) return;
      last = now;
      setRetry((value) => value + 1);
    };
    window.addEventListener(PERMISSION_STALE_EVENT, onStale);
    return () => window.removeEventListener(PERMISSION_STALE_EVENT, onStale);
  }, []);

  React.useEffect(() => {
    if (!userId) return;

    let current = true;
    // Render from the tab's last copy while the fresh one loads (read here, not
    // during render, so the server and client first paint stay the same).
    const cached = readCachedPermission(userId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cached) setPermission((previous) => previous ?? cached);

    void groupPermissionService
      .me()
      .then((result) => {
        if (!current) return;
        if (result.user_id !== userId) {
          throw new Error('ข้อมูลสิทธิ์ไม่ตรงกับผู้ใช้ที่เข้าสู่ระบบ');
        }
        setError(null);
        setPermission(result);
        writeCachedPermission(result);
      })
      .catch((reason: unknown) => {
        if (current) setError({ userId, retry, message: messageOf(reason) });
      });

    return () => {
      current = false;
    };
  }, [retry, userId]);

  const currentError =
    error && error.userId === userId && error.retry === retry ? error.message : null;
  const currentPermission = permission?.user_id === userId ? permission : null;
  // SYSTEM_MANAGER ไม่ต้องอยู่ในกลุ่มสิทธิ์
  const hasActiveGroup = Boolean(
    currentPermission &&
      (isSystemManager(currentPermission) ||
        (currentPermission.groups.length > 0 &&
      currentPermission.groups.every(
          (group) => group.status.code?.toUpperCase() === ACTIVE_STATUS_CODE,
        ))),
  );
  const items =
    currentPermission && hasActiveGroup ? currentPermission.menus.map(toMenuItem) : [];
  const pagePermission =
    currentPermission && hasActiveGroup
      ? resolvePagePermission(currentPermission, pathname)
      : null;
  const normalizedPathname = normalizeMenuPath(pathname);
  const isAuthenticatedUtilityPath = Boolean(
    normalizedPathname && AUTHENTICATED_UTILITY_PATHS.has(normalizedPathname),
  );
  const canAccess = isAuthenticatedUtilityPath || (pagePermission?.canAccess ?? false);
  const fallbackPath =
    currentPermission && hasActiveGroup
      ? findPermissionFallbackPath(currentPermission)
      : null;
  const shouldRedirect = Boolean(
    currentPermission &&
      !canAccess &&
      fallbackPath &&
      fallbackPath !== normalizeMenuPath(pathname),
  );

  React.useEffect(() => {
    if (shouldRedirect && fallbackPath) {
      router.replace(fallbackPath);
    }
  }, [fallbackPath, router, shouldRedirect]);

  if (currentError) {
    return (
      <PermissionLoadError
        detail={currentError}
        loggingOut={loggingOut}
        onRetry={() => setRetry((value) => value + 1)}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (!currentPermission) {
    return (
      <Box sx={{ display: 'grid', minHeight: '100vh', placeItems: 'center' }}>
        <CircularProgress aria-label="กำลังตรวจสอบสิทธิ์เมนู" />
      </Box>
    );
  }

  if (!canAccess) {
    if (shouldRedirect) {
      return (
        <Box sx={{ display: 'grid', minHeight: '100vh', placeItems: 'center' }}>
          <CircularProgress aria-label="กำลังเปลี่ยนไปยังหน้าที่ได้รับสิทธิ์" />
        </Box>
      );
    }

    return (
      <Box sx={{ display: 'grid', minHeight: '100vh', placeItems: 'center', p: 3 }}>
        <Stack spacing={2} sx={{ width: '100%', maxWidth: 520, alignItems: 'center' }}>
          <Alert severity="warning" data-testid="permission-denied-message" sx={{ width: '100%' }}>
            คุณไม่มีสิทธิ์เข้าถึงหน้านี้ และไม่พบเมนูอื่นที่บัญชีนี้ได้รับสิทธิ์
          </Alert>
          <Button
            variant="contained"
            color="error"
            startIcon={loggingOut ? <CircularProgress size={18} color="inherit" /> : <LogoutIcon />}
            disabled={loggingOut}
            onClick={() => void handleLogout()}
          >
            {loggingOut ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <MenuPermissionContext.Provider value={{ items, permission: currentPermission }}>
      {children}
    </MenuPermissionContext.Provider>
  );
}
