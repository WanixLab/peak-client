"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlineOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import NewReleasesOutlinedIcon from "@mui/icons-material/NewReleasesOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import MoreHorizOutlinedIcon from "@mui/icons-material/MoreHorizOutlined";
import { useAppDispatch } from "@/redux/hooks";
import { toggleSidebar } from "@/redux/slices/uiSlice";
import { logoutUser } from "@/redux/slices/authSlice";
import { useSession } from "@/hooks/useSession";
import { appConfig, layoutConfig } from "@/config";
import { ACCENT } from "@/theme/accents";
import { userTypeColor } from "@/theme/userTypeColors";
import {
  headerSystemUpdates,
  systemUpdateCategoryLabels,
} from "@/data/systemUpdates";
import {
  notificationCategoryLabels,
  type NotificationCategory,
} from "@/data/notifications";
import { useNotifications } from "@/components/notifications/NotificationProvider";
import Breadcrumbs from "./Breadcrumbs";
import AccountMenuContent from "./AccountMenuContent";
import ThemeToggle from "./ThemeToggle";

/** Help, system updates and notifications are not in use yet — flip to show them again. */
const SHOW_HEADER_TOOLS = false;

const notificationColors: Record<NotificationCategory, string> = {
  assignment: ACCENT.blue,
  evaluation: ACCENT.violet,
  result: ACCENT.green,
  comment: ACCENT.cyan,
  system: ACCENT.amber,
  security: ACCENT.red,
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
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
  const userAvatarColor = userTypeColor(
    user?.userType?.code ?? user?.role ?? "USER",
  );
  const hasProfile = Boolean(user?.profile_url);
  const {
    notifications,
    unreadCount: unreadNotificationCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  } = useNotifications();
  const headerNotificationItems = notifications.slice(0, 5);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [supportAnchorEl, setSupportAnchorEl] =
    React.useState<null | HTMLElement>(null);
  const [updatesAnchorEl, setUpdatesAnchorEl] =
    React.useState<null | HTMLElement>(null);
  const [notificationAnchorEl, setNotificationAnchorEl] =
    React.useState<null | HTMLElement>(null);
  const [mobileToolsAnchorEl, setMobileToolsAnchorEl] =
    React.useState<null | HTMLElement>(null);
  const [unreadUpdateIds, setUnreadUpdateIds] = React.useState(
    () =>
      new Set(
        headerSystemUpdates
          .filter((update) => !update.read)
          .map((update) => update.id),
      ),
  );
  const canManageUpdates = user?.userType?.code === "SYSTEM_MANAGER";

  /** Revoke the session on the server, clear it locally, then go to /login. */
  const handleLogout = async () => {
    setAnchorEl(null);
    await dispatch(logoutUser());
    router.replace(appConfig.routes.login);
  };

  const handleOpenProfile = () => {
    setAnchorEl(null);
    router.push("/profile");
  };

  const handleOpenAccountPage = (path: string) => {
    setAnchorEl(null);
    router.push(path);
  };

  const handleOpenSupport = (path: string) => {
    setSupportAnchorEl(null);
    router.push(path);
  };

  const handleOpenUpdate = (id?: string, manage = false) => {
    setUpdatesAnchorEl(null);
    if (id) {
      setUnreadUpdateIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
    router.push(
      manage
        ? "/system-updates#manage"
        : id
          ? `/system-updates#system-${id}`
          : "/system-updates",
    );
  };

  const handleOpenNotification = (id?: string, href?: string) => {
    setNotificationAnchorEl(null);
    if (id) {
      markNotificationRead(id);
    }
    router.push(href ?? "/notifications");
  };

  const handleOpenMobileTool = (path: string) => {
    setMobileToolsAnchorEl(null);
    router.push(path);
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        top: 0,
        height: layoutConfig.headerHeight,
        justifyContent: "center",
      }}
    >
      <Toolbar
        sx={{
          minHeight: `${layoutConfig.headerHeight}px !important`,
          gap: { xs: 0.25, sm: 0.5, md: 1 },
          px: { xs: 1, sm: 2 },
        }}
      >
        <IconButton
          edge="start"
          color="inherit"
          aria-label="toggle sidebar"
          onClick={() => dispatch(toggleSidebar())}
        >
          <MenuIcon />
        </IconButton>

        <Box
          sx={{
            display: { xs: "none", sm: "block" },
            minWidth: 0,
            maxWidth: { sm: 240, md: 360, lg: "none" },
            overflow: "hidden",
          }}
        >
          <Breadcrumbs />
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        {SHOW_HEADER_TOOLS && (
          <>
            <Tooltip title="ศูนย์ช่วยเหลือ">
              <IconButton
                color="inherit"
                sx={{ display: { xs: "none", md: "inline-flex" } }}
                aria-label="เปิดเมนูช่วยเหลือ"
                aria-controls={supportAnchorEl ? "support-menu" : undefined}
                aria-haspopup="true"
                aria-expanded={supportAnchorEl ? "true" : undefined}
                onClick={(event) => setSupportAnchorEl(event.currentTarget)}
              >
                <HelpOutlineIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title="อัปเดตระบบ">
              <IconButton
                color="inherit"
                sx={{ display: { xs: "none", md: "inline-flex" } }}
                aria-label="เปิดเมนูอัปเดตระบบ"
                aria-controls={
                  updatesAnchorEl ? "system-updates-menu" : undefined
                }
                aria-haspopup="true"
                aria-expanded={updatesAnchorEl ? "true" : undefined}
                onClick={(event) => setUpdatesAnchorEl(event.currentTarget)}
              >
                <Badge
                  color="primary"
                  badgeContent={unreadUpdateIds.size}
                  max={9}
                  overlap="circular"
                >
                  <NewReleasesOutlinedIcon />
                </Badge>
              </IconButton>
            </Tooltip>

            <Menu
              id="system-updates-menu"
              anchorEl={updatesAnchorEl}
              open={Boolean(updatesAnchorEl)}
              onClose={() => setUpdatesAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{
                paper: {
                  sx: {
                    width: { xs: 330, sm: 380 },
                    maxWidth: "calc(100vw - 24px)",
                    mt: 1,
                  },
                },
              }}
            >
              <Stack
                direction="row"
                sx={{
                  px: 2,
                  py: 1,
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    อัปเดตระบบ
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ข่าวสารและการเปลี่ยนแปลงล่าสุด
                  </Typography>
                </Box>
                {unreadUpdateIds.size > 0 && (
                  <ButtonBase
                    onClick={() => setUnreadUpdateIds(new Set<string>())}
                    sx={{
                      color: "primary.main",
                      borderRadius: 1,
                      px: 1,
                      py: 0.5,
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                      อ่านทั้งหมด
                    </Typography>
                  </ButtonBase>
                )}
              </Stack>
              <Divider />
              {headerSystemUpdates.map((update) => {
                const unread = unreadUpdateIds.has(update.id);
                const color =
                  update.category === "maintenance"
                    ? ACCENT.amber
                    : update.category === "security"
                      ? ACCENT.green
                      : ACCENT.violet;
                return (
                  <MenuItem
                    key={update.id}
                    onClick={() => handleOpenUpdate(update.id)}
                    sx={{
                      py: 1.25,
                      alignItems: "flex-start",
                      whiteSpace: "normal",
                    }}
                  >
                    <ListItemIcon sx={{ mt: 0.25, color }}>
                      <NewReleasesOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Stack
                        direction="row"
                        sx={{ gap: 1, alignItems: "center" }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: unread ? 700 : 600, flexGrow: 1 }}
                        >
                          {update.title}
                        </Typography>
                        {unread && (
                          <Box
                            aria-label="ยังไม่ได้อ่าน"
                            sx={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              bgcolor: "primary.main",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 0.25 }}
                      >
                        {systemUpdateCategoryLabels[update.category]}
                        {update.version ? ` · ${update.version}` : ""}
                        {update.publishedAt
                          ? ` · ${update.publishedAt.split(" · ")[0]}`
                          : ""}
                      </Typography>
                    </Box>
                  </MenuItem>
                );
              })}
              <Divider />
              <MenuItem onClick={() => handleOpenUpdate()}>
                <ListItemIcon>
                  <NewReleasesOutlinedIcon fontSize="small" />
                </ListItemIcon>
                ดูอัปเดตทั้งหมด
              </MenuItem>
              {canManageUpdates && (
                <MenuItem onClick={() => handleOpenUpdate(undefined, true)}>
                  <ListItemIcon>
                    <EditOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  จัดการประกาศอัปเดต
                </MenuItem>
              )}
              {unreadUpdateIds.size === 0 && (
                <Box
                  sx={{
                    px: 2,
                    pb: 1,
                    display: "flex",
                    gap: 0.75,
                    alignItems: "center",
                    color: "text.secondary",
                  }}
                >
                  <CheckCircleOutlinedIcon sx={{ fontSize: 15 }} />
                  <Typography variant="caption">
                    อ่านประกาศล่าสุดครบแล้ว
                  </Typography>
                </Box>
              )}
            </Menu>

            <Menu
              id="support-menu"
              anchorEl={supportAnchorEl}
              open={Boolean(supportAnchorEl)}
              onClose={() => setSupportAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{ paper: { sx: { width: 290, mt: 1 } } }}
            >
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  ต้องการความช่วยเหลือ?
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  เลือกหัวข้อเพื่อไปยังส่วนที่ต้องการ
                </Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => handleOpenSupport("/support")}>
                <ListItemIcon>
                  <MenuBookOutlinedIcon fontSize="small" />
                </ListItemIcon>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    ศูนย์ช่วยเหลือ
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    คู่มือและคำถามที่พบบ่อย
                  </Typography>
                </Box>
              </MenuItem>
              <MenuItem
                onClick={() => handleOpenSupport("/support#report-issue")}
              >
                <ListItemIcon>
                  <BugReportOutlinedIcon fontSize="small" />
                </ListItemIcon>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    แจ้งบั๊กหรือปัญหา
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ส่งรายละเอียดให้ทีมงานตรวจสอบ
                  </Typography>
                </Box>
              </MenuItem>
              <MenuItem
                onClick={() => handleOpenSupport("/support#contact-support")}
              >
                <ListItemIcon>
                  <SupportAgentOutlinedIcon fontSize="small" />
                </ListItemIcon>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    ติดต่อทีม Support
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    อีเมลและโทรศัพท์ติดต่อ
                  </Typography>
                </Box>
              </MenuItem>
            </Menu>

            <Tooltip title="เมนูเพิ่มเติม">
              <IconButton
                color="inherit"
                aria-label="เปิดเมนูเพิ่มเติม"
                aria-controls={
                  mobileToolsAnchorEl ? "mobile-tools-menu" : undefined
                }
                aria-haspopup="true"
                aria-expanded={mobileToolsAnchorEl ? "true" : undefined}
                onClick={(event) => setMobileToolsAnchorEl(event.currentTarget)}
                sx={{ display: { xs: "inline-flex", md: "none" } }}
              >
                <Badge
                  color="primary"
                  badgeContent={unreadUpdateIds.size}
                  max={9}
                  overlap="circular"
                >
                  <MoreHorizOutlinedIcon />
                </Badge>
              </IconButton>
            </Tooltip>

            <Menu
              id="mobile-tools-menu"
              anchorEl={mobileToolsAnchorEl}
              open={Boolean(mobileToolsAnchorEl)}
              onClose={() => setMobileToolsAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{
                paper: {
                  sx: { width: 280, maxWidth: "calc(100vw - 24px)", mt: 1 },
                },
              }}
            >
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  เมนูลัด
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ความช่วยเหลือและข่าวสารระบบ
                </Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => handleOpenMobileTool("/support")}>
                <ListItemIcon>
                  <HelpOutlineIcon fontSize="small" />
                </ListItemIcon>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    ศูนย์ช่วยเหลือ
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    คู่มือ แจ้งปัญหา และติดต่อ Support
                  </Typography>
                </Box>
              </MenuItem>
              <MenuItem onClick={() => handleOpenMobileTool("/system-updates")}>
                <ListItemIcon>
                  <Badge
                    color="primary"
                    badgeContent={unreadUpdateIds.size}
                    max={9}
                  >
                    <NewReleasesOutlinedIcon fontSize="small" />
                  </Badge>
                </ListItemIcon>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    อัปเดตระบบ
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ข่าวสารและการเปลี่ยนแปลงล่าสุด
                  </Typography>
                </Box>
              </MenuItem>
              {canManageUpdates && (
                <MenuItem
                  onClick={() => handleOpenMobileTool("/system-updates#manage")}
                >
                  <ListItemIcon>
                    <EditOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  จัดการประกาศอัปเดต
                </MenuItem>
              )}
            </Menu>

            <Tooltip title="การแจ้งเตือน">
              <IconButton
                color="inherit"
                aria-label="เปิดเมนูการแจ้งเตือน"
                aria-controls={
                  notificationAnchorEl ? "notifications-menu" : undefined
                }
                aria-haspopup="true"
                aria-expanded={notificationAnchorEl ? "true" : undefined}
                onClick={(event) =>
                  setNotificationAnchorEl(event.currentTarget)
                }
              >
                <Badge
                  color="error"
                  badgeContent={unreadNotificationCount}
                  max={9}
                  overlap="circular"
                >
                  <NotificationsNoneIcon />
                </Badge>
              </IconButton>
            </Tooltip>

            <Menu
              id="notifications-menu"
              anchorEl={notificationAnchorEl}
              open={Boolean(notificationAnchorEl)}
              onClose={() => setNotificationAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{
                paper: {
                  sx: {
                    width: { xs: 340, sm: 410 },
                    maxWidth: "calc(100vw - 24px)",
                    mt: 1,
                  },
                },
              }}
            >
              <Stack
                direction="row"
                sx={{
                  px: 2,
                  py: 1.25,
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    การแจ้งเตือน
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {unreadNotificationCount > 0
                      ? `มี ${unreadNotificationCount} รายการที่ยังไม่ได้อ่าน`
                      : "คุณอ่านรายการล่าสุดครบแล้ว"}
                  </Typography>
                </Box>
                {unreadNotificationCount > 0 && (
                  <ButtonBase
                    onClick={markAllNotificationsRead}
                    sx={{
                      color: "primary.main",
                      borderRadius: 1,
                      px: 1,
                      py: 0.5,
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                      อ่านทั้งหมด
                    </Typography>
                  </ButtonBase>
                )}
              </Stack>
              <Divider />
              {headerNotificationItems.map((notification) => {
                const unread = !notification.read;
                const color = notificationColors[notification.category];
                return (
                  <MenuItem
                    key={notification.id}
                    onClick={() =>
                      handleOpenNotification(notification.id, notification.href)
                    }
                    sx={{
                      py: 1.35,
                      alignItems: "flex-start",
                      whiteSpace: "normal",
                      bgcolor: unread
                        ? (theme) => alpha(theme.palette.primary.main, 0.045)
                        : undefined,
                    }}
                  >
                    <ListItemIcon sx={{ mt: 0.25, color }}>
                      <NotificationsNoneIcon fontSize="small" />
                    </ListItemIcon>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center" }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: unread ? 700 : 600, flexGrow: 1 }}
                        >
                          {notification.title}
                        </Typography>
                        {unread && (
                          <Box
                            aria-label="ยังไม่ได้อ่าน"
                            sx={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              bgcolor: "error.main",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 0.25 }}
                      >
                        {notification.message}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ display: "block", mt: 0.5, color }}
                      >
                        {notificationCategoryLabels[notification.category]} ·{" "}
                        {notification.createdAt}
                      </Typography>
                    </Box>
                  </MenuItem>
                );
              })}
              <Divider />
              <MenuItem
                onClick={() => handleOpenNotification()}
                sx={{ justifyContent: "center", color: "primary.main" }}
              >
                <DoneAllOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  ดูการแจ้งเตือนทั้งหมด
                </Typography>
              </MenuItem>
            </Menu>
          </>
        )}

        <Divider
          orientation="vertical"
          sx={{
            display: { xs: "none", md: "block" },
            height: 24,
            alignSelf: "center",
            mx: 0.5,
          }}
        />

        <ThemeToggle />

        <ButtonBase
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="account menu"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: { xs: 0, lg: 1 },
            borderRadius: 2,
            p: { xs: 0.25, sm: 0.5 },
            pr: { xs: 0.25, lg: 1 },
            ml: { xs: 0, sm: 0.25, md: 0.5 },
            "&:hover": { bgcolor: "action.hover" },
          }}
        >
          <Box
            sx={{
              textAlign: "right",
              display: { xs: "none", lg: "block" },
              lineHeight: 1.2,
            }}
          >
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, lineHeight: 1.2 }}
            >
              {user?.name ?? "User"}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textTransform: "capitalize" }}
            >
              {user?.userType?.name ?? user?.role ?? ""}
            </Typography>
          </Box>
          <Avatar
            src={user?.profile_url ?? undefined}
            alt={user?.name ?? "User"}
            sx={{
              width: { xs: 36, sm: 40 },
              height: { xs: 36, sm: 40 },
              flexShrink: 0,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: 0.4,
              ...(hasProfile
                ? {
                    bgcolor: "action.hover",
                    border: "2px solid",
                    borderColor: "background.paper",
                    boxShadow: (theme) =>
                      `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
                  }
                : {
                    color: userAvatarColor,
                    background: `linear-gradient(145deg, ${alpha(userAvatarColor, 0.2)}, ${alpha(userAvatarColor, 0.08)})`,
                    border: `1px solid ${alpha(userAvatarColor, 0.24)}`,
                    boxShadow: `0 3px 10px ${alpha(userAvatarColor, 0.14)}`,
                  }),
            }}
          >
            {initials(user?.name ?? "User")}
          </Avatar>
          <KeyboardArrowDownIcon
            sx={{
              color: "text.secondary",
              display: { xs: "none", lg: "block" },
            }}
          />
        </ButtonBase>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{
            paper: {
              sx: {
                width: 300,
                maxWidth: "calc(100vw - 24px)",
                mt: 1,
                borderRadius: 2,
              },
            },
          }}
        >
          <AccountMenuContent
            name={user?.name ?? "User"}
            username={user?.username ?? ""}
            role={user?.userType?.name ?? user?.role}
            roleCode={user?.userType?.code ?? user?.role}
            avatarUrl={user?.profile_url ?? undefined}
            avatarColor={userAvatarColor}
            onOpenProfile={handleOpenProfile}
            onOpenSecurity={() => handleOpenAccountPage("/profile#security")}
            onOpenNotificationSettings={() =>
              handleOpenAccountPage("/settings/notification-settings")
            }
            onLogout={() => void handleLogout()}
          />
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
