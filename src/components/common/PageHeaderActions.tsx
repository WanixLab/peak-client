'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { SvgIconComponent } from '@mui/icons-material';
import { Box, Divider, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';

/*
 * มาตรฐานปุ่มใน PageHeader (เรียงซ้าย → ขวา):
 *
 * 1. เครื่องมือ   — `HeaderIconAction` ไอคอนอย่างเดียว + tooltip (ดูตัวอย่าง, ดาวน์โหลด)
 * 2. เมนูเพิ่มเติม — `HeaderMoreMenu` ใส่คำสั่งที่ใช้ไม่บ่อยและคำสั่งอันตราย (เก็บถาวร, ลบ)
 * 3. ปุ่มข้อความ — `HeaderAction` ไม่เกิน 2 ปุ่ม คำสั่งหลักอยู่ขวาสุด
 * 4. ย้อนกลับ    — `HeaderBackAction` ขวาสุดเสมอ คั่นด้วยเส้นแบ่ง
 *
 * ปุ่มข้อความเป็นสีขาวโปร่งใส (glass) และเป็นสีเต็มตาม `intent` เมื่อ hover (ย้อนกลับเป็นสีขาวทึบ) ส่วนปุ่มไอคอนเป็นสีขาวทึบ:
 * เผยแพร่/นำกลับมาใช้/สร้างใหม่ = เขียว, แก้ไข = เหลืองอำพัน, ดูตัวอย่าง = ฟ้า,
 * คัดลอก/สร้างแม่แบบ = คราม, เก็บถาวร = แดง, ย้อนกลับ = ขาว, อื่นๆ = ม่วงเข้ม
 */

/** Wraps header actions in one right-aligned row that wraps on narrow screens. */
export function HeaderActionGroup({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 1,
        justifyContent: 'flex-end',
        // Phones: one full-width button per row.
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        width: { xs: '100%', sm: 'auto' },
        '& > *, & > * > *, & button': { width: { xs: '100%', sm: 'auto' } },
        maxWidth: { sm: 440, lg: 760, xl: 'none' },
      }}
    >
      {children}
    </Box>
  );
}

function LinkOrSpan({ href, children }: { href?: string; children: ReactNode }) {
  return href ? (
    <Box component={Link} href={href} sx={{ textDecoration: 'none', display: 'inline-flex' }}>
      {children}
    </Box>
  ) : (
    // span keeps the tooltip working while the button is disabled
    <Box component="span" sx={{ display: 'inline-flex' }}>
      {children}
    </Box>
  );
}

interface ActionBase {
  icon: SvgIconComponent;
  href?: string;
  disabled?: boolean;
  loading?: boolean;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** `data-testid` of the button for Playwright. */
  testId?: string;
}

/** Icon-only tool button with a tooltip. */
export function HeaderIconAction({ title, ...props }: ActionBase & { title: string }) {
  return (
    <Tooltip title={title}>
      <LinkOrSpan href={props.href}>
        <Button
          variant="solid"
          color="#ffffff"
          iconOnly
          aria-label={title}
          disabled={props.disabled}
          loading={props.loading}
          onClick={props.onClick}
          startIcon={props.icon}
          data-testid={props.testId}
        />
      </LinkOrSpan>
    </Tooltip>
  );
}

/**
 * What an action does, which sets its colour so it reads at a glance:
 * `publish` / `restore` / `create` green (go live or add), `edit` amber
 * (change a draft), `neutral` deep violet. All are solid fills.
 */
export type HeaderActionIntent =
  | 'publish'
  | 'restore'
  | 'create'
  | 'edit'
  | 'preview'
  | 'copy'
  | 'archive'
  | 'close'
  | 'unpublish'
  | 'back'
  | 'neutral';

const INTENT_COLOR: Record<HeaderActionIntent, string> = {
  publish: ACCENT.green,
  restore: ACCENT.green,
  create: ACCENT.green,
  edit: ACCENT.amber,
  preview: ACCENT.cyan,
  copy: ACCENT.indigo,
  archive: ACCENT.red,
  close: ACCENT.amber,
  unpublish: ACCENT.red,
  back: '#ffffff',
  neutral: '#4C1D95',
};

/** Back stands out as opaque white; the rest are translucent. */
const SOLID_WHITE_INTENTS = new Set<HeaderActionIntent>(['back']);

/** Labelled action: `primary` is the page's one main call to action. */
export function HeaderAction({
  children,
  intent = 'neutral',
  title,
  ...props
}: ActionBase & { children: ReactNode; intent?: HeaderActionIntent; title?: string }) {
  const action = (
    <LinkOrSpan href={props.href}>
      <Button
        variant={SOLID_WHITE_INTENTS.has(intent) ? 'white' : 'glass'}
        color={INTENT_COLOR[intent]}
        disabled={props.disabled}
        loading={props.loading}
        onClick={props.onClick}
        startIcon={props.icon}
        data-testid={props.testId}
      >
        {children}
      </Button>
    </LinkOrSpan>
  );
  return title ? <Tooltip title={title}><span>{action}</span></Tooltip> : action;
}

export interface HeaderMenuItem {
  label: string;
  icon: SvgIconComponent;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** `data-testid` of the menu item for Playwright. */
  testId?: string;
}

/** "More" menu for rare and destructive commands; danger items sit last, in red. */
export function HeaderMoreMenu({
  items,
  title = 'คำสั่งเพิ่มเติม',
  testId,
}: {
  /** Falsy entries are skipped, so callers can write `cond && {...}`. */
  items: (HeaderMenuItem | false | null | undefined)[];
  title?: string;
  /** `data-testid` of the "more" button for Playwright. */
  testId?: string;
}) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const visible = items.filter((item): item is HeaderMenuItem => Boolean(item));
  if (!visible.length) return null;
  const safe = visible.filter((item) => !item.danger);
  const danger = visible.filter((item) => item.danger);

  const renderItem = (item: HeaderMenuItem) => {
    const Icon = item.icon;
    return (
      <MenuItem
        key={item.label}
        disabled={item.disabled}
        data-testid={item.testId}
        onClick={() => {
          setAnchor(null);
          item.onClick();
        }}
        sx={item.danger ? { color: ACCENT.red, '&:hover': { bgcolor: alpha(ACCENT.red, 0.08) } } : undefined}
      >
        <ListItemIcon sx={{ color: 'inherit' }}>
          <Icon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{item.label}</ListItemText>
      </MenuItem>
    );
  };

  return (
    <>
      <HeaderIconAction
        title={title}
        icon={MoreHorizRoundedIcon}
        onClick={(event) => setAnchor(event.currentTarget)}
        testId={testId}
      />
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 0.75, minWidth: 220 } } }}
      >
        {safe.map(renderItem)}
        {safe.length > 0 && danger.length > 0 && <Divider />}
        {danger.map(renderItem)}
      </Menu>
    </>
  );
}

/** Back to the list — always the last action, after a thin separator. */
export function HeaderBackAction({
  href,
  title = 'กลับหน้ารายการ',
  label,
  onClick,
  disabled,
  testId,
}: {
  href?: string;
  title?: string;
  /** `data-testid` of the button for Playwright. */
  testId?: string;
  /** Use instead of `href` when leaving needs a guard (e.g. unsaved changes). */
  onClick?: () => void;
  disabled?: boolean;
  /** Show as a labelled white button instead of an icon. */
  label?: string;
}) {
  return (
    <>
      {/* เส้นคั่นแสดงเฉพาะเมื่อมีปุ่มอื่นอยู่ก่อนหน้า */}
      <Box sx={{ display: { xs: 'none', sm: 'block' }, '&:first-child': { display: 'none' }, width: '1px', height: 24, mx: 0.25, bgcolor: alpha('#fff', 0.25) }} />
      {label ? (
        <HeaderAction intent="back" icon={ArrowBackRoundedIcon} href={href} onClick={onClick} disabled={disabled} title={title} testId={testId}>
          {label}
        </HeaderAction>
      ) : (
        <HeaderIconAction title={title} icon={ArrowBackRoundedIcon} href={href} onClick={onClick} disabled={disabled} testId={testId} />
      )}
    </>
  );
}
