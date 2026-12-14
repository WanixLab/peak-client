import type { Breakpoint } from '@mui/material';
import type { SvgIconComponent } from '@mui/icons-material';
// Outlined ("minimal") icon set — thin single-weight glyphs for the sidebar.
import DashboardIcon from '@mui/icons-material/DashboardOutlined';
import HomeIcon from '@mui/icons-material/HomeOutlined';
import PeopleIcon from '@mui/icons-material/PeopleOutlined';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import ManageAccountsIcon from '@mui/icons-material/ManageAccountsOutlined';
import AssessmentIcon from '@mui/icons-material/AssessmentOutlined';
import SummarizeIcon from '@mui/icons-material/SummarizeOutlined';
import TimelineIcon from '@mui/icons-material/TimelineOutlined';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActiveOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUserOutlined';
import RateReviewIcon from '@mui/icons-material/RateReviewOutlined';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import AssignmentIndIcon from '@mui/icons-material/AssignmentIndOutlined';
import GradeIcon from '@mui/icons-material/GradeOutlined';
import ScoreIcon from '@mui/icons-material/ScoreOutlined';
import FileDownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import DynamicFormIcon from '@mui/icons-material/DynamicFormOutlined';
import BuildIcon from '@mui/icons-material/BuildOutlined';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooksOutlined';
import RuleIcon from '@mui/icons-material/RuleOutlined';
import StorageIcon from '@mui/icons-material/StorageOutlined';
import AccountTreeIcon from '@mui/icons-material/AccountTreeOutlined';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonthOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBookOutlined';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import WidgetsIcon from '@mui/icons-material/WidgetsOutlined';
import PaletteIcon from '@mui/icons-material/PaletteOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import AssignmentIcon from '@mui/icons-material/AssignmentOutlined';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import LabelIcon from '@mui/icons-material/LabelOutlined';

import appSettingJson from '../../app.setting.json';
import layoutConfigJson from './layout/layout.config.json';
import themeConfigJson from './theme/theme.config.json';
import componentsConfigJson from './components/components.config.json';
import groupRolesConfigJson from './domain/groupRoles.config.json';
import evaluationTypesConfigJson from './domain/evaluationTypes.config.json';

/**
 * Configuration loader.
 *
 * All editable settings live in the sibling `*.config.json` files so they can
 * be changed without touching code. This module just types that data and adds
 * the small bits JSON can't express (env overrides, icon components, helpers).
 */

// --- App config -----------------------------------------------------------
// app.setting.json (repo root) holds app/api/auth/routes plus per-env
// overrides under `environments`. NEXT_PUBLIC_APP_ENV picks the env at build
// time; NEXT_PUBLIC_API_URL (if set) still wins for api.baseUrl.

export const APP_ENVS = ['local', 'dev', 'uat', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

const rawAppEnv = process.env.NEXT_PUBLIC_APP_ENV ?? '';
const appEnv: AppEnv = (APP_ENVS as readonly string[]).includes(rawAppEnv)
  ? (rawAppEnv as AppEnv)
  : 'local';

const { environments, app: appInfo, ...appBase } = appSettingJson;

interface AppEnvOverride {
  api?: Partial<typeof appBase.api>;
  auth?: Partial<typeof appBase.auth>;
  routes?: Partial<typeof appBase.routes>;
}

const envOverride: AppEnvOverride =
  (environments as Record<string, AppEnvOverride>)[appEnv] ?? {};

export const appConfig = {
  ...appInfo,
  env: appEnv,
  api: {
    ...appBase.api,
    ...envOverride.api,
    baseUrl:
      process.env.NEXT_PUBLIC_API_URL ||
      envOverride.api?.baseUrl ||
      appBase.api.baseUrl,
  },
  auth: { ...appBase.auth, ...envOverride.auth },
  routes: { ...appBase.routes, ...envOverride.routes },
};

export type AppConfig = typeof appConfig;

// --- Layout config --------------------------------------------------------

export interface LayoutConfig {
  drawerWidth: number;
  miniDrawerWidth: number;
  headerHeight: number;
  permanentDrawerBreakpoint: Breakpoint;
  sidebarDefaultOpen: boolean;
}

export const layoutConfig = layoutConfigJson as LayoutConfig;

// --- Theme config ---------------------------------------------------------

/**
 * A single typography variant. `fontSize` is required; everything else
 * (weight, transform, letter-spacing, …) is optional — set only what you
 * want to override. The index signature keeps it assignable to MUI's
 * CSS-based variant type and allows any extra CSS token.
 */
export interface ThemeVariantConfig {
  fontSize: string;
  fontWeight?: number;
  [key: string]: string | number | undefined;
}

/** The typography variants that can be tuned from `theme.config.json`. */
export type ThemeVariantName =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'subtitle1'
  | 'subtitle2'
  | 'body1'
  | 'body2'
  | 'button'
  | 'caption'
  | 'overline';

export interface ThemeConfig {
  colors: {
    primary: string;
    secondary: string;
    light: {
      backgroundDefault: string;
      backgroundPaper: string;
      divider: string;
      textPrimary: string;
      textSecondary: string;
    };
    dark: {
      backgroundDefault: string;
      backgroundPaper: string;
      /** Lighter brand color used as the primary in dark mode. */
      primary: string;
      divider: string;
      textPrimary: string;
      textSecondary: string;
    };
  };
  shape: {
    borderRadius: number;
  };
  typography: {
    baseFontSize: number;
    /** Multiplier for every font size in the app (1 = 100%). See `src/lib/fontScale.ts`. */
    fontScale: number;
    fontFamily: string[];
    variants: Record<ThemeVariantName, ThemeVariantConfig>;
  };
}

/**
 * Theme tokens (colors, font sizes/weights per variant, radius) editable from
 * `theme.config.json` without touching code. Consumed by `src/theme/theme.ts`
 * to build the MUI theme, so a change here re-skins the whole app.
 */
export const themeConfig = themeConfigJson as ThemeConfig;

// --- Components config ---------------------------------------------------

/** Size token for Button/Chip; spacing values are MUI units (×8px), the rest px. */
export interface ControlSizeConfig {
  height: number;
  px: number;
  gap: number;
  font: number;
  icon: number;
  radius: number;
  /** Corner radius for icon-only buttons (falls back to `radius`). */
  iconRadius?: number;
}

export interface ComponentsConfig {
  shadow: { base: string; baseDark: string; hover: string; hoverDark: string; hoverLift: number };
  transition: string;
  button: { fontWeight: number; sizes: Record<'sm' | 'md' | 'lg', ControlSizeConfig> };
  chip: { fontWeight: number; sizes: Record<'sm' | 'md', ControlSizeConfig> };
  card: { radius: number; softRadius: number };
  kpiCard: {
    radius: number;
    iconBadge: { large: number; compact: number };
    valueFontSize: { large: number; compact: number };
  };
  pageHeader: { radius: number; titleWeight: number; gradientTo: string };
  sectionHeader: { titleWeight: number };
  input: { focusRingOpacity: number; focusRingWidth: number };
  table: { headFontSize: string; headFontWeight: number };
  tooltip: { fontSize: string; radius: number };
  /** Global toast defaults (see `components/common/AppToast`). */
  toast: {
    position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    /** ms before auto-close. */
    duration: number;
    /** ms for toasts that carry a retry action. */
    retryDuration: number;
    variant: 'soft' | 'solid' | 'outlined';
    /** px, card width cap. */
    maxWidth: number;
    /** px from the screen edge. */
    offsetTop: number;
    /** px between stacked toasts. */
    gap: number;
    visibleToasts: number;
    /** theme units. */
    radius: number;
    closable: boolean;
    /** Thai heading used when a toast has no title. */
    titles: Record<'error' | 'success' | 'warning' | 'info', string>;
    retryLabel: string;
    closeLabel: string;
  };
}

/**
 * Look of the shared components (sizes, radii, shadows, weights), editable from
 * `components.config.json`. Radii are in theme units (× `shape.borderRadius`)
 * except `tooltip.radius` (px). Colours stay in `theme.config.json`.
 */
export const componentsConfig = componentsConfigJson as ComponentsConfig;

// --- Group roles config ---------------------------------------------------

export type GroupRoleCode = 'ADVISOR' | 'LEADER' | 'MEMBER';

/**
 * ชื่อและสีของบทบาทในกลุ่ม (ที่ปรึกษา/หัวหน้า/สมาชิก) แก้ได้ที่
 * `groupRoles.config.json` — ใช้ร่วมกันทั้งหน้ากลุ่ม และเมนูประเมิน
 */
export const groupRolesConfig = groupRolesConfigJson as Record<GroupRoleCode, { label: string; color: string }>;

/** สีของบทบาท — code ที่ไม่รู้จักใช้สีของสมาชิก */
export const groupRoleColor = (code: string | null | undefined): string =>
  groupRolesConfig[code as GroupRoleCode]?.color ?? groupRolesConfig.MEMBER.color;

// --- Evaluation types ---------------------------------------------------

export type EvaluationTypeCode = 'SELF' | 'PEER' | 'ADVISOR' | 'COMMITTEE';

/**
 * ชื่อและสีของรูปแบบการประเมิน — `evaluationTypes.config.json` เป็นจุดเดียวที่กำหนด
 * ใช้ร่วมกันทั้งระบบ (ชิป ตัวกรอง กราฟ) เพื่อให้รูปแบบเดียวกันเป็นสีเดียวกันทุกหน้า
 */
export const evaluationTypesConfig = evaluationTypesConfigJson as Record<EvaluationTypeCode, { label: string; color: string }>;

/** ชื่อ + สีของรูปแบบ — รับได้ทั้งตัวเล็ก/ตัวใหญ่ (self / SELF); code ที่ไม่รู้จักใช้สีเทา */
export const evaluationTypeConfig = (code: string | null | undefined): { label: string; color: string } =>
  evaluationTypesConfig[(code ?? '').toUpperCase() as EvaluationTypeCode] ?? { label: code ?? '', color: '#64748B' };

// --- Menu config ----------------------------------------------------------

/**
 * Maps values from the backend's `menus.icon` column to MUI icon components.
 * The same resolver is used by the permission editor and the signed-in user's
 * API-driven sidebar.
 */
const iconMap: Record<string, SvgIconComponent> = {
  Home: HomeIcon,
  Dashboard: DashboardIcon,
  People: PeopleIcon,
  Description: DescriptionIcon,
  Settings: SettingsIcon,
  ManageAccounts: ManageAccountsIcon,
  Assessment: AssessmentIcon,
  Summarize: SummarizeIcon,
  Timeline: TimelineIcon,
  NotificationsActive: NotificationsActiveIcon,
  VerifiedUser: VerifiedUserIcon,
  RateReview: RateReviewIcon,
  AssignmentTurnedIn: AssignmentTurnedInIcon,
  History: HistoryIcon,
  AssignmentInd: AssignmentIndIcon,
  Grade: GradeIcon,
  Score: ScoreIcon,
  FileDownload: FileDownloadIcon,
  DynamicForm: DynamicFormIcon,
  Build: BuildIcon,
  LibraryBooks: LibraryBooksIcon,
  Rule: RuleIcon,
  Storage: StorageIcon,
  AccountTree: AccountTreeIcon,
  CalendarMonth: CalendarMonthIcon,
  MenuBook: MenuBookIcon,
  AdminPanelSettings: AdminPanelSettingsIcon,
  FactCheck: FactCheckIcon,
  Widgets: WidgetsIcon,
  Palette: PaletteIcon,
  Groups: GroupsIcon,
  Assignment: AssignmentIcon,
  School: SchoolIcon,
};

/** Same map keyed by a normalized name, so lookups tolerate case and separators. */
const iconLookup = new Map(
  Object.entries(iconMap).map(([name, Icon]) => [normalizeIconName(name), Icon]),
);

function normalizeIconName(name: string): string {
  return name.replace(/[-_\s]/g, '').toLowerCase();
}

/**
 * Resolve an icon name to its component. Tolerates the spelling variants a
 * database column tends to collect (`ManageAccounts`, `manage_accounts`,
 * `manage-accounts`) and falls back when the name is empty or unknown.
 *
 * @example
 * const Icon = resolveIcon(node.icon, LabelIcon);
 * return <Icon fontSize="small" />;
 */
export function resolveIcon(
  name: string | null | undefined,
  fallback: SvgIconComponent = LabelIcon,
): SvgIconComponent {
  if (!name) return fallback;
  return iconLookup.get(normalizeIconName(name)) ?? fallback;
}

/** A single navigation entry, with its icon resolved to a component. */
export interface MenuItem {
  id: string;
  title: string;
  /** Route to navigate to. Optional for parents that only group `children`. */
  path?: string;
  icon: SvgIconComponent;
  /** Nested items rendered as a collapsible submenu. */
  children?: MenuItem[];
}

// ─── Status colours (one place for every status colour: chips, charts, KPIs) ───
export * from './theme/statuses';
export * from './theme/chartColors';
export * from './theme/categoryColors';
