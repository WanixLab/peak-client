'use client';

import {
  Avatar,
  Box,
  Divider,
  ListItemIcon,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonIcon from '@mui/icons-material/Person';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import Chip from '@/components/common/Chip';
import { userTypeColor } from '@/theme/userTypeColors';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

interface AccountMenuContentProps {
  name: string;
  username: string;
  role?: string;
  roleCode?: string;
  avatarUrl?: string;
  avatarColor: string;
  onOpenProfile: () => void;
  onOpenSecurity: () => void;
  onOpenNotificationSettings: () => void;
  /** แสดงเมนู Dev Tools เมื่อส่งมา */
  onOpenDevTools?: () => void;
  onLogout: () => void;
}

export default function AccountMenuContent({
  name,
  username,
  role,
  roleCode,
  avatarUrl,
  avatarColor,
  onOpenProfile,
  onOpenSecurity,
  onOpenNotificationSettings,
  onOpenDevTools,
  onLogout,
}: AccountMenuContentProps) {
  const hasProfile = Boolean(avatarUrl);

  return (
    <>
      <Stack direction="row" spacing={1.5} sx={{ px: 2, py: 1.75, alignItems: 'center' }}>
        <Avatar
          src={avatarUrl}
          alt={name}
          sx={{
            width: 46,
            height: 46,
            flexShrink: 0,
            fontSize: 13,
            fontWeight: 700,
            color: hasProfile ? undefined : avatarColor,
            bgcolor: hasProfile ? 'action.hover' : alpha(avatarColor, 0.12),
            border: '1px solid',
            borderColor: hasProfile ? 'divider' : alpha(avatarColor, 0.24),
          }}
        >
          {initials(name)}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
            {name}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
            {username}
          </Typography>
          {role && (
            <Box sx={{ mt: 0.75, display: 'flex' }}>
              <Chip size="sm" variant="plain" label={role} color={userTypeColor(roleCode)} />
            </Box>
          )}
        </Box>
      </Stack>
      <Divider />
      <MenuItem onClick={onOpenProfile}>
        <ListItemIcon>
          <PersonIcon fontSize="small" />
        </ListItemIcon>
        โปรไฟล์ของฉัน
      </MenuItem>
      {/* <MenuItem onClick={onOpenSecurity}>
        <ListItemIcon>
          <SecurityOutlinedIcon fontSize="small" />
        </ListItemIcon>
        บัญชีและความปลอดภัย
      </MenuItem> */}
      <MenuItem onClick={onOpenNotificationSettings}>
        <ListItemIcon>
          <NotificationsNoneIcon fontSize="small" />
        </ListItemIcon>
        ตั้งค่าการแจ้งเตือน
      </MenuItem>
      {onOpenDevTools && (
        <MenuItem onClick={onOpenDevTools} data-testid="account-menu-dev-tools">
          <ListItemIcon>
            <BugReportOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Dev Tools
        </MenuItem>
      )}
      <Divider />
      <MenuItem
        onClick={onLogout}
        sx={{ color: 'error.main', '&:hover': { bgcolor: (theme) => alpha(theme.palette.error.main, 0.08) } }}
      >
        <ListItemIcon sx={{ color: 'error.main' }}>
          <LogoutIcon fontSize="small" />
        </ListItemIcon>
        ออกจากระบบ
      </MenuItem>
    </>
  );
}
