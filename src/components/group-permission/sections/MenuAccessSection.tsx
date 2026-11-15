'use client';

import * as React from 'react';
import { Box, Checkbox, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import SectionAccordion from '../SectionAccordion';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  PERM_META,
  allLeafNodes,
  leafNodesOf,
  type PermLevel,
} from '../groupPermissionForm';
import { resolveIcon } from '@/config';
import type { SvgIconComponent } from '@mui/icons-material';
import type { GroupMenuNodeDto } from '@/models';

/** Fixed width of each access-checkbox column, so headers and rows line up. */
const COL_W = 120;

/** Page ids a node governs: its own id when it's a leaf, else its leaves'. */
const leafIdsOf = (node: GroupMenuNodeDto): string[] => leafNodesOf(node).map((n) => n.id);

// ---------------------------------------------------------------------------
// Left rail — selectable pill list of top-level menus with a granted count.
// ---------------------------------------------------------------------------

/** A tiny icon+count pill summarising one access level on a rail item. */
function StatusChip({
  icon: Icon,
  count,
  color,
  active,
}: {
  icon: typeof VisibilityIcon;
  count: number;
  color: string;
  active: boolean;
}) {
  return (
    <Stack
      direction="row"
      spacing={0.25}
      sx={(theme) => ({
        alignItems: 'center',
        px: 0.6,
        py: 0.15,
        borderRadius: 999,
        bgcolor: active ? alpha(theme.palette.common.white, 0.22) : alpha(color, 0.14),
        color: active ? 'common.white' : color,
      })}
    >
      <Icon sx={{ fontSize: 14 }} />
      <Box component="span" sx={{ fontSize: 11, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {count}
      </Box>
    </Stack>
  );
}

function MenuRailItem({
  node,
  icon,
  viewOnly,
  manage,
  active,
  onSelect,
}: {
  node: GroupMenuNodeDto;
  /** Already resolved from `node.icon` by the caller. */
  icon: SvgIconComponent;
  /** Pages set to view-only (excludes manage). */
  viewOnly: number;
  /** Pages set to manage. */
  manage: number;
  active: boolean;
  onSelect: () => void;
}) {
  const empty = viewOnly === 0 && manage === 0;
  const Icon = icon;
  return (
    <Stack
      direction="row"
      spacing={1}
      data-testid="group-menu-access-rail-item"
      onClick={onSelect}
      sx={(theme) => ({
        alignItems: 'center',
        px: 1.5,
        py: 1.25,
        borderRadius: 1.5,
        cursor: 'pointer',
        transition: 'background-color .15s ease, color .15s ease',
        ...(active
          ? { bgcolor: 'primary.main', color: 'primary.contrastText' }
          : {
              bgcolor: 'background.paper',
              color: 'text.primary',
              border: '1px solid',
              borderColor: 'divider',
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.06), borderColor: 'primary.main' },
            }),
      })}
    >
      <Icon
        fontSize="small"
        sx={{ flexShrink: 0, color: active ? 'inherit' : 'text.secondary' }}
      />
      <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0, fontWeight: active ? 700 : 500 }} noWrap>
        {node.name}
      </Typography>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
        {empty ? (
          <Box
            sx={(theme) => ({
              width: 8,
              height: 8,
              borderRadius: '50%',
              border: '1.5px solid',
              borderColor: active ? alpha(theme.palette.common.white, 0.5) : 'divider',
            })}
          />
        ) : (
          <>
            {viewOnly > 0 && (
              <StatusChip icon={VisibilityIcon} count={viewOnly} color={ACCENT.blue} active={active} />
            )}
            {manage > 0 && (
              <StatusChip icon={EditIcon} count={manage} color={ACCENT.green} active={active} />
            )}
          </>
        )}
      </Stack>
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Detail pane — pages of the selected menu with access checkboxes.
// ---------------------------------------------------------------------------

/** A checkbox sized to one aligned column. */
function ColCheckbox({
  checked,
  indeterminate,
  onToggle,
  testId,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onToggle: () => void;
  testId?: string;
}) {
  return (
    <Box sx={{ width: COL_W, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
      <Checkbox size="small" checked={checked} indeterminate={indeterminate} onChange={onToggle} slotProps={{ input: { 'data-testid': testId } as React.InputHTMLAttributes<HTMLInputElement> }} />
    </Box>
  );
}

function AccessRow({
  title,
  level,
  onChange,
  last,
}: {
  title: string;
  level: PermLevel;
  onChange: (next: PermLevel) => void;
  last?: boolean;
}) {
  return (
    <Stack
      direction="row"
      data-testid="group-menu-access-row"
      sx={{
        alignItems: 'center',
        px: 2,
        py: 1,
        borderBottom: last ? 'none' : '1px solid',
        borderColor: 'divider',
        transition: 'background-color .12s ease',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0 }} noWrap>
        {title}
      </Typography>
      <ColCheckbox
        checked={level !== 'none'}
        testId="group-menu-access-view-checkbox"
        onToggle={() => onChange(level === 'none' ? 'view' : 'none')}
      />
      <ColCheckbox
        checked={level === 'manage'}
        testId="group-menu-access-manage-checkbox"
        onToggle={() => onChange(level === 'manage' ? 'view' : 'manage')}
      />
    </Stack>
  );
}

function MenuDetail({
  node,
  levelOf,
  onChange,
  grantedTotal,
}: {
  node: GroupMenuNodeDto;
  levelOf: (id: string) => PermLevel;
  onChange: (id: string, level: PermLevel) => void;
  grantedTotal: number;
}) {
  // A top-level menu that is itself a page has no submenu rows — it gets a
  // single "เข้าถึงหน้านี้" row instead, and no master checkboxes.
  const isPage = node.children.length === 0;
  const leaves = leafNodesOf(node);
  const childIds = isPage ? [] : leaves.map((l) => l.id);
  const allView = childIds.length > 0 && childIds.every((id) => levelOf(id) !== 'none');
  const allManage = childIds.length > 0 && childIds.every((id) => levelOf(id) === 'manage');
  const someView = childIds.some((id) => levelOf(id) !== 'none');
  const someManage = childIds.some((id) => levelOf(id) === 'manage');
  const setMany = (next: PermLevel) => childIds.forEach((id) => onChange(id, next));
  const subCount = childIds.length;

  return (
    <Box>
      {/* Purple header bar */}
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          gap: 1,
          px: 2,
          py: 1.5,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
            {node.name}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>
            {subCount > 0 ? `${subCount} เมนูย่อย` : 'หน้าเดี่ยว'}
          </Typography>
        </Box>
        <Box
          sx={(theme) => ({
            px: 1.25,
            py: 0.4,
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            bgcolor: alpha(theme.palette.common.white, 0.2),
          })}
        >
          {grantedTotal} เมนูที่กำหนดสิทธิ์
        </Box>
      </Stack>

      {/* Column header row with master checkboxes */}
      <Stack
        direction="row"
        sx={{ alignItems: 'center', px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Typography
          variant="caption"
          sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: '0.04em', color: 'text.secondary' }}
        >
          เมนูย่อย
        </Typography>
        {(['view', 'manage'] as const).map((k) => (
          <Box key={k} sx={{ width: COL_W, textAlign: 'center', flexShrink: 0 }}>
            <Typography
              variant="caption"
              sx={{ display: 'block', color: 'text.secondary', fontWeight: 700 }}
            >
              {PERM_META[k].label}
            </Typography>
            {!isPage && (
              <Checkbox
                size="small"
                sx={{ p: 0.25 }}
                checked={k === 'view' ? allView : allManage}
                indeterminate={k === 'view' ? !allView && someView : !allManage && someManage}
                slotProps={{ input: { 'data-testid': `group-menu-access-all-${k}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }}
                onChange={() =>
                  k === 'view' ? setMany(allView ? 'none' : 'view') : setMany(allManage ? 'view' : 'manage')
                }
              />
            )}
          </Box>
        ))}
      </Stack>

      {/* Rows */}
      {isPage ? (
        <AccessRow title="เข้าถึงหน้านี้" level={levelOf(node.id)} onChange={(l) => onChange(node.id, l)} last />
      ) : (
        leaves.map((leaf, i) => (
          <AccessRow
            key={leaf.id}
            title={leaf.name}
            level={levelOf(leaf.id)}
            onChange={(l) => onChange(leaf.id, l)}
            last={i === leaves.length - 1}
          />
        ))
      )}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------

/** "เมนูที่เข้าถึงได้" — master/detail menu permission editor. */
export default function MenuAccessSection({
  catalog,
  permissions,
  onChange,
  open,
  onToggle,
}: {
  /** The menu tree from `GET /group-permission/available-menus`. */
  catalog: GroupMenuNodeDto[];
  permissions: Record<string, PermLevel>;
  onChange: (id: string, level: PermLevel) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const [selectedId, setSelectedId] = React.useState('');
  const levelOf = React.useCallback(
    (id: string): PermLevel => permissions[id] ?? 'none',
    [permissions],
  );

  const selected = catalog.find((n) => n.id === selectedId) ?? catalog[0];
  const allLeafIds = React.useMemo(() => allLeafNodes(catalog).map((n) => n.id), [catalog]);
  // `menus.icon` holds a MUI icon name; a menu without one gets a neutral tag.
  const railIcons = React.useMemo(
    () => new Map(catalog.map((node) => [node.id, resolveIcon(node.icon)])),
    [catalog],
  );

  // Total granted pages across every menu — shown in the detail header badge.
  const grantedTotal = allLeafIds.filter((id) => levelOf(id) !== 'none').length;
  const allView = allLeafIds.length > 0 && grantedTotal === allLeafIds.length;
  const allManage = allLeafIds.length > 0 && allLeafIds.every((id) => levelOf(id) === 'manage');

  /** Apply one level to every page across all menus. */
  const setAll = (level: PermLevel) => allLeafIds.forEach((id) => onChange(id, level));

  return (
    <SectionAccordion
      icon={MenuOpenIcon}
      title="เมนูที่เข้าถึงได้"
      hint="เลือกเมนูด้านซ้าย แล้วติ๊ก “ดูได้อย่างเดียว” หรือ “จัดการได้” ให้แต่ละหน้า — ไม่ติ๊กเลย = กลุ่มนี้จะไม่เห็นหน้านั้น"
      expanded={open}
      onToggle={onToggle}
      testId="group-form-menu-section"
    >
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
      {/* Summary + bulk actions across every menu */}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
          กำหนดสิทธิ์แล้ว{' '}
          <Box component="span" sx={{ fontWeight: 700, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
            {grantedTotal}
          </Box>
          /{allLeafIds.length} หน้า
        </Typography>
        <Button
          size="sm"
          variant="ghost"
          color={ACCENT.gray}
          startIcon={VisibilityIcon}
          data-testid="group-menu-access-view-all-button"
          onClick={() => setAll('view')}
          disabled={allView}
        >
          ดูได้ทั้งหมด
        </Button>
        <Button
          size="sm"
          variant="ghost"
          color={ACCENT.gray}
          startIcon={EditIcon}
          data-testid="group-menu-access-manage-all-button"
          onClick={() => setAll('manage')}
          disabled={allManage}
        >
          จัดการได้ทั้งหมด
        </Button>
        <Button
          size="sm"
          variant="ghost"
          color={ACCENT.red}
          startIcon={ClearAllIcon}
          data-testid="group-menu-access-clear-all-button"
          onClick={() => setAll('none')}
          disabled={grantedTotal === 0}
        >
          ล้างทั้งหมด
        </Button>
      </Stack>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2,
          alignItems: 'flex-start',
        }}
      >
        {/* Left rail */}
        <Stack spacing={1} sx={{ width: { xs: '100%', md: 260 }, flexShrink: 0 }}>
          {catalog.map((node) => {
            const levels = leafIdsOf(node).map((id) => levelOf(id));
            const viewOnly = levels.filter((l) => l === 'view').length;
            const manage = levels.filter((l) => l === 'manage').length;
            return (
              <MenuRailItem
                key={node.id}
                node={node}
                icon={railIcons.get(node.id) ?? resolveIcon(null)}
                viewOnly={viewOnly}
                manage={manage}
                active={node.id === selected?.id}
                onSelect={() => setSelectedId(node.id)}
              />
            );
          })}
        </Stack>

        {/* Detail pane */}
        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            width: '100%',
            borderRadius: 1.25,
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          }}
        >
          {selected && (
            <MenuDetail node={selected} levelOf={levelOf} onChange={onChange} grantedTotal={grantedTotal} />
          )}
        </Box>
      </Box>
      </Box>
    </SectionAccordion>
  );
}
