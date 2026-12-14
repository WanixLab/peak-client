'use client';

import * as React from 'react';
import { Box, Checkbox, LinearProgress, Stack, Typography } from '@mui/material';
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
import { uiPx } from '@/lib/fontScale';

/** Fixed width of each access-checkbox column, so headers and rows line up. */
const COL_W = 136;

/** Accent and icon per access column — view reads blue, manage reads green. */
const COL_COLOR = { view: ACCENT.blue, manage: ACCENT.green } as const;
const COL_ICON = { view: VisibilityIcon, manage: EditIcon } as const;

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
      spacing={1.25}
      data-testid="group-menu-access-rail-item"
      onClick={onSelect}
      sx={(theme) => ({
        alignItems: 'center',
        px: 1,
        py: 0.875,
        borderRadius: 1.5,
        cursor: 'pointer',
        border: '1px solid',
        transition: 'background-color .15s ease, border-color .15s ease, box-shadow .15s ease',
        ...(active
          ? {
              bgcolor: 'primary.main',
              borderColor: 'primary.main',
              color: 'primary.contrastText',
              boxShadow: `0 6px 16px -6px ${alpha(theme.palette.primary.main, 0.55)}`,
            }
          : {
              bgcolor: 'background.paper',
              color: 'text.primary',
              borderColor: 'divider',
              '&:hover': {
                bgcolor: alpha(theme.palette.primary.main, 0.04),
                borderColor: alpha(theme.palette.primary.main, 0.4),
              },
            }),
      })}
    >
      <Box
        sx={(theme) => ({
          width: uiPx(32),
          height: uiPx(32),
          borderRadius: 1.25,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          transition: 'background-color .15s ease',
          bgcolor: active
            ? alpha(theme.palette.common.white, 0.18)
            : alpha(theme.palette.primary.main, 0.08),
          color: active ? 'inherit' : 'primary.main',
        })}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Box>
      <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0, fontWeight: active ? 700 : 500 }} noWrap>
        {node.name}
      </Typography>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0, pr: 0.5 }}>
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
              <StatusChip icon={VisibilityIcon} count={viewOnly} color={COL_COLOR.view} active={active} />
            )}
            {manage > 0 && (
              <StatusChip icon={EditIcon} count={manage} color={COL_COLOR.manage} active={active} />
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

/** A checkbox sized to one aligned column, tinted with its column's accent. */
function ColCheckbox({
  checked,
  indeterminate,
  onToggle,
  testId,
  color,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onToggle: () => void;
  testId?: string;
  color: string;
}) {
  return (
    <Box sx={{ width: COL_W, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
      <Checkbox
        size="small"
        checked={checked}
        indeterminate={indeterminate}
        onChange={onToggle}
        sx={{ '&.Mui-checked, &.MuiCheckbox-indeterminate': { color } }}
        slotProps={{ input: { 'data-testid': testId } as React.InputHTMLAttributes<HTMLInputElement> }}
      />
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
        px: 2.5,
        py: 0.75,
        borderBottom: last ? 'none' : '1px solid',
        borderColor: 'divider',
        transition: 'background-color .12s ease',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      {/* Level dot — hollow when no access, filled with the level's accent. */}
      <Box
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          flexShrink: 0,
          mr: 1.25,
          transition: 'background-color .15s ease',
          ...(level === 'none'
            ? { border: '1.5px solid', borderColor: 'divider' }
            : { bgcolor: COL_COLOR[level] }),
        }}
      />
      <Typography
        variant="body2"
        sx={{ flexGrow: 1, minWidth: 0, color: level === 'none' ? 'text.secondary' : 'text.primary' }}
        noWrap
      >
        {title}
      </Typography>
      <ColCheckbox
        checked={level !== 'none'}
        color={COL_COLOR.view}
        testId="group-menu-access-view-checkbox"
        onToggle={() => onChange(level === 'none' ? 'view' : 'none')}
      />
      <ColCheckbox
        checked={level === 'manage'}
        color={COL_COLOR.manage}
        testId="group-menu-access-manage-checkbox"
        onToggle={() => onChange(level === 'manage' ? 'view' : 'manage')}
      />
    </Stack>
  );
}

function MenuDetail({
  node,
  icon: Icon,
  levelOf,
  onChange,
}: {
  node: GroupMenuNodeDto;
  icon: SvgIconComponent;
  levelOf: (id: string) => PermLevel;
  onChange: (id: string, level: PermLevel) => void;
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
  // Pages this menu governs (itself when it's a page) and how many are granted.
  const ownIds = isPage ? [node.id] : childIds;
  const ownGranted = ownIds.filter((id) => levelOf(id) !== 'none').length;

  return (
    <Box>
      {/* Header — tinted band with the menu's icon tile */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={(theme) => ({
          alignItems: 'center',
          px: 2.5,
          py: 2,
          bgcolor: alpha(theme.palette.primary.main, 0.05),
          borderBottom: '1px solid',
          borderColor: 'divider',
        })}
      >
        <Box
          sx={(theme) => ({
            width: uiPx(40),
            height: uiPx(40),
            borderRadius: 1.5,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            boxShadow: `0 6px 14px -6px ${alpha(theme.palette.primary.main, 0.6)}`,
          })}
        >
          <Icon sx={{ fontSize: 22 }} />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap>
            {node.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {subCount > 0 ? `${subCount} เมนูย่อย` : 'หน้าเดี่ยว'}
          </Typography>
        </Box>
        <Box
          sx={(theme) => ({
            px: 1.25,
            py: 0.4,
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
            color: ownGranted > 0 ? 'primary.main' : 'text.secondary',
            bgcolor:
              ownGranted > 0
                ? alpha(theme.palette.primary.main, 0.1)
                : alpha(theme.palette.text.primary, 0.05),
          })}
        >
          กำหนดแล้ว {ownGranted}/{ownIds.length}
        </Box>
      </Stack>

      {/* Column header row with master checkboxes */}
      <Stack
        direction="row"
        sx={{ alignItems: 'center', px: 2.5, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Typography
          variant="caption"
          sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: '0.04em', color: 'text.secondary' }}
        >
          {isPage ? 'สิทธิ์' : 'เมนูย่อย'}
        </Typography>
        {(['view', 'manage'] as const).map((k) => {
          const ColIcon = COL_ICON[k];
          return (
            <Stack key={k} sx={{ width: COL_W, alignItems: 'center', flexShrink: 0 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: COL_COLOR[k] }}>
                <ColIcon sx={{ fontSize: 14 }} />
                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                  {PERM_META[k].label}
                </Typography>
              </Stack>
              {!isPage && (
                <Checkbox
                  size="small"
                  sx={{ p: 0.25, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: COL_COLOR[k] } }}
                  checked={k === 'view' ? allView : allManage}
                  indeterminate={k === 'view' ? !allView && someView : !allManage && someManage}
                  slotProps={{ input: { 'data-testid': `group-menu-access-all-${k}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }}
                  onChange={() =>
                    k === 'view' ? setMany(allView ? 'none' : 'view') : setMany(allManage ? 'view' : 'manage')
                  }
                />
              )}
            </Stack>
          );
        })}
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

  // Total granted pages across every menu — shown in the summary progress.
  const grantedTotal = allLeafIds.filter((id) => levelOf(id) !== 'none').length;
  const allView = allLeafIds.length > 0 && grantedTotal === allLeafIds.length;
  const allManage = allLeafIds.length > 0 && allLeafIds.every((id) => levelOf(id) === 'manage');
  const grantedPct = allLeafIds.length > 0 ? (grantedTotal / allLeafIds.length) * 100 : 0;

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
      <Box>
        {/* Summary progress + bulk actions across every menu */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' }, mb: 2 }}
        >
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box sx={{ maxWidth: 360 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                กำหนดสิทธิ์แล้ว{' '}
                <Box component="span" sx={{ fontWeight: 700, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                  {grantedTotal}
                </Box>
                /{allLeafIds.length} หน้า
              </Typography>
              <LinearProgress
                variant="determinate"
                value={grantedPct}
                sx={(theme) => ({
                  height: 6,
                  borderRadius: 8,
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                  '& .MuiLinearProgress-bar': { borderRadius: 8, bgcolor: 'primary.main' },
                })}
              />
            </Box>
          </Box>
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Button
              size="sm"
              variant="solid"
              color={COL_COLOR.view}
              startIcon={VisibilityIcon}
              data-testid="group-menu-access-view-all-button"
              onClick={() => setAll('view')}
              disabled={allView}
            >
              ดูได้ทั้งหมด
            </Button>
            <Button
              size="sm"
              variant="solid"
              color={COL_COLOR.manage}
              startIcon={EditIcon}
              data-testid="group-menu-access-manage-all-button"
              onClick={() => setAll('manage')}
              disabled={allManage}
            >
              จัดการได้ทั้งหมด
            </Button>
            <Box sx={{ width: '1px', height: 20, bgcolor: 'divider', mx: 0.5 }} />
            <Button
              size="sm"
              variant="solid"
              color={ACCENT.red}
              startIcon={ClearAllIcon}
              data-testid="group-menu-access-clear-all-button"
              onClick={() => setAll('none')}
              disabled={grantedTotal === 0}
            >
              ล้างทั้งหมด
            </Button>
          </Stack>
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
          <Stack spacing={0.75} sx={{ width: { xs: '100%', md: 260 }, flexShrink: 0 }}>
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
            sx={(theme) => ({
              ...softCard(theme),
              flexGrow: 1,
              minWidth: 0,
              width: '100%',
              bgcolor: 'background.paper',
              overflow: 'hidden',
            })}
          >
            {selected && (
              <MenuDetail
                node={selected}
                icon={railIcons.get(selected.id) ?? resolveIcon(null)}
                levelOf={levelOf}
                onChange={onChange}
              />
            )}
          </Box>
        </Box>
      </Box>
    </SectionAccordion>
  );
}
