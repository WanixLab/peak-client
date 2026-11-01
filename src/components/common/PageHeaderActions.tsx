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
 * 3. ปุ่มรอง      — `HeaderAction tone="secondary"` มีข้อความ ไม่เกิน 1 ปุ่ม
 * 4. ปุ่มหลัก     — `HeaderAction` (tone="primary") มีข้อความ หน้าละ 1 ปุ่มเท่านั้น
 *
 * ปุ่มที่มีข้อความเป็นสีเต็ม (solid) ตาม `intent` ส่วนปุ่มไอคอนเป็นสีขาวทึบ:
 * เผยแพร่/นำกลับมาใช้ = เขียว, สร้างใหม่ = น้ำเงิน, แก้ไข = เหลืองอำพัน, อื่นๆ = ม่วงเข้ม
 * 5. ย้อนกลับ    — `HeaderBackAction` ขวาสุดเสมอ คั่นด้วยเส้นแบ่ง
 *
 * ห้ามใส่ปุ่มสีแดงทึบบนหัวหน้า — คำสั่งอันตรายต้องอยู่ในเมนูเพิ่มเติม
 */

/** Wraps header actions in one right-aligned row that wraps on narrow screens. */
export function HeaderActionGroup({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        justifyContent: 'flex-end',
        maxWidth: { sm: 380, lg: 620, xl: 'none' },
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
        />
      </LinkOrSpan>
    </Tooltip>
  );
}

/**
 * What an action does, which sets its colour so it reads at a glance:
 * `publish` / `restore` green (go live), `create` blue (new thing), `edit` amber
 * (change a draft), `neutral` deep violet. All are solid fills.
 */
export type HeaderActionIntent = 'publish' | 'restore' | 'create' | 'edit' | 'neutral';

const INTENT_COLOR: Record<HeaderActionIntent, string> = {
  publish: ACCENT.green,
  restore: ACCENT.green,
  create: ACCENT.blue,
  edit: ACCENT.amber,
  neutral: '#4C1D95',
};

/** Labelled action: `primary` is the page's one main call to action. */
export function HeaderAction({
  children,
  tone = 'primary',
  intent = 'neutral',
  ...props
}: ActionBase & { children: ReactNode; tone?: 'primary' | 'secondary'; intent?: HeaderActionIntent }) {
  return (
    <LinkOrSpan href={props.href}>
      <Button
        variant="solid"
        color={INTENT_COLOR[intent]}
        disabled={props.disabled}
        loading={props.loading}
        onClick={props.onClick}
        startIcon={props.icon}
      >
        {children}
      </Button>
    </LinkOrSpan>
  );
}

export interface HeaderMenuItem {
  label: string;
  icon: SvgIconComponent;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

/** "More" menu for rare and destructive commands; danger items sit last, in red. */
export function HeaderMoreMenu({
  items,
  title = 'คำสั่งเพิ่มเติม',
}: {
  /** Falsy entries are skipped, so callers can write `cond && {...}`. */
  items: (HeaderMenuItem | false | null | undefined)[];
  title?: string;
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
export function HeaderBackAction({ href, title = 'กลับหน้ารายการ' }: { href: string; title?: string }) {
  return (
    <>
      <Box sx={{ width: '1px', height: 24, mx: 0.25, bgcolor: alpha('#fff', 0.25) }} />
      <HeaderIconAction title={title} icon={ArrowBackRoundedIcon} href={href} />
    </>
  );
}
