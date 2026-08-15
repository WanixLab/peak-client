'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  ButtonBase,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useAppDispatch } from '@/redux/hooks';
import { toggleSidebar } from '@/redux/slices/uiSlice';
import { logoutUser } from '@/redux/slices/authSlice';
import { useSession } from '@/hooks/useSession';
import { appConfig, layoutConfig } from '@/config';
import { ACCENT } from '@/theme/accents';
import Breadcrumbs from './Breadcrumbs';
import ThemeToggle from './ThemeToggle';

const avatarColors = [ACCENT.blue, ACCENT.violet, ACCENT.cyan, ACCENT.pink];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function avatarColor(code: string): string {
  const index = [...code].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return avatarColors[index % avatarColors.length];
}

/**
 * Top header bar for the content column: sidebar toggle + breadcrumb trail on
 * the left, notifications, theme switch and the user menu on the right.
 *
 * It sticks to the top of the main column (the brand lives in the sidebar), so
 * it spans the content area beside the drawer rather than across the whole app.
 */
export default function Header() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  // `useSession()` = ข้อมูล session ที่ล็อกอินอยู่ (session.username / .name / .role …)
  const session = useSession();
  const user = session.user;
  const userAvatarColor = avatarColor(user?.userType?.code ?? user?.role ?? 'USER');
  const hasProfile = Boolean(user?.profile_url);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  /** Revoke the session on the server, clear it locally, then go to /login. */
  const handleLogout = async () => {
    setAnchorEl(null);
    await dispatch(logoutUser());
    router.replace(appConfig.routes.login);
  };

  const handleOpenProfile = () => {
    setAnchorEl(null);
    router.push('/profile');
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        top: 0,
        height: layoutConfig.headerHeight,
        justifyContent: 'center',
      }}
    >
      <Toolbar sx={{ gap: 1 }}>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="toggle sidebar"
          onClick={() => dispatch(toggleSidebar())}
        >
          <MenuIcon />
        </IconButton>

        <Breadcrumbs />

        <Box sx={{ flexGrow: 1 }} />

        <ThemeToggle />

        <Tooltip title="Notifications">
          <IconButton color="inherit" aria-label="notifications">
            <Badge color="error" variant="dot" overlap="circular">
              <NotificationsNoneIcon />
            </Badge>
          </IconButton>
        </Tooltip>

        <ButtonBase
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="account menu"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            borderRadius: 2,
            p: 0.5,
            pr: 1,
            ml: 0.5,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' }, lineHeight: 1.2 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
              {user?.name ?? 'User'}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
              {user?.userType?.name ?? user?.role ?? ''}
            </Typography>
          </Box>
          <Avatar
            src={user?.profile_url ?? undefined}
            alt={user?.name ?? 'User'}
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: 0.4,
              ...(hasProfile ? {
                bgcolor: 'action.hover',
                border: '2px solid',
                borderColor: 'background.paper',
                boxShadow: (theme) => `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
              } : {
                color: userAvatarColor,
                background: `linear-gradient(145deg, ${alpha(userAvatarColor, 0.2)}, ${alpha(userAvatarColor, 0.08)})`,
                border: `1px solid ${alpha(userAvatarColor, 0.24)}`,
                boxShadow: `0 3px 10px ${alpha(userAvatarColor, 0.14)}`,
              }),
            }}
          >
            {initials(user?.name ?? 'User')}
          </Avatar>
          <KeyboardArrowDownIcon sx={{ color: 'text.secondary' }} />
        </ButtonBase>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2">{user?.name ?? 'User'}</Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.username ?? ''}
            </Typography>
          </Box>
          <Divider />
          <MenuItem onClick={handleOpenProfile}>
            <ListItemIcon>
              <PersonIcon fontSize="small" />
            </ListItemIcon>
            โปรไฟล์ของฉัน
          </MenuItem>
          <MenuItem onClick={handleLogout}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            ออกจากระบบ
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
