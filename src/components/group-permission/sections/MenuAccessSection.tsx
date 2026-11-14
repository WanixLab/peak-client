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
  actionColumns,
  allLeafNodes,
  leafNodesOf,
  levelOfCodes,
  offeredCodes,
  type ActionColumn,
} from '../groupPermissionForm';
import { resolveIcon } from '@/config';
import type { SvgIconComponent } from '@mui/icons-material';
import type { GroupMenuNodeDto } from '@/models';

/** Fixed width of each access-checkbox column, so headers and rows line up. */
const COL_W = 76;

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
  disabled,
  onToggle,
  testId,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onToggle: () => void;
  testId?: string;
}) {
  return (
    <Box sx={{ width: COL_W, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
      <Checkbox
        size="small"
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        onChange={onToggle}
        slotProps={{ input: { 'data-testid': testId } as React.InputHTMLAttributes<HTMLInputElement> }}
      />
    </Box>
  );
}

/**
 * ติ๊กหรือเอาติ๊ก action หนึ่งของเมนู
 *  - เอา VIEW ออก = ไม่เห็นเมนูนี้เลย
 *  - เอา action อื่นออกตอนติ๊ก MANAGE อยู่ = เอา MANAGE ออกด้วย
 */
function toggledCodes(codes: string[], code: string): string[] {
  if (codes.includes(code)) {
    if (code === 'VIEW') return [];
    return codes.filter((c) => c !== code && c !== 'MANAGE');
  }
  return [...codes, code];
}

function AccessRow({
  title,
  node,
  columns,
  codes,
  onChange,
  last,
}: {
  title: string;
  node: GroupMenuNodeDto;
  columns: ActionColumn[];
  codes: string[];
  onChange: (node: GroupMenuNodeDto, codes: string[]) => void;
  last?: boolean;
}) {
  const full = codes.includes('MANAGE');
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
      <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 160 }} noWrap>
        {title}
      </Typography>
      {columns.map((col) => (
        <ColCheckbox
          key={col.code}
          checked={codes.includes(col.code)}
          // MANAGE ครอบคลุมทุก action: ช่องอื่นล็อกไว้ ยกเว้น VIEW ที่ใช้ปิดทั้งเมนู
          disabled={full && col.code !== 'MANAGE' && col.code !== 'VIEW'}
          testId={`group-menu-access-${col.code.toLowerCase()}-checkbox`}
          onToggle={() => onChange(node, toggledCodes(codes, col.code))}
        />
      ))}
    </Stack>
  );
}

function MenuDetail({
  node,
  columns,
  codesOf,
  onChange,
  grantedTotal,
}: {
  node: GroupMenuNodeDto;
  columns: ActionColumn[];
  codesOf: (id: string) => string[];
  onChange: (node: GroupMenuNodeDto, codes: string[]) => void;
  grantedTotal: number;
}) {
  // A top-level menu that is itself a page has no submenu rows — it gets a
  // single "เข้าถึงหน้านี้" row instead, and no master checkboxes.
  const isPage = node.children.length === 0;
  const leaves = leafNodesOf(node);
  const subCount = isPage ? 0 : leaves.length;

  /** สถานะ master checkbox ของคอลัมน์ (นับเฉพาะเมนูย่อยที่มี action นั้น) */
  const columnState = (code: string) => {
    const relevant = leaves.filter((l) => offeredCodes(l).includes(code));
    const on = relevant.filter((l) => codesOf(l.id).includes(code)).length;
    return { relevant, all: relevant.length > 0 && on === relevant.length, some: on > 0 };
  };
  const toggleColumn = (code: string) => {
    const { relevant, all } = columnState(code);
    relevant.forEach((leaf) => {
      const cur = codesOf(leaf.id);
      const has = cur.includes(code);
      if (all && has) onChange(leaf, toggledCodes(cur, code));
      if (!all && !has) onChange(leaf, [...cur, code]);
    });
  };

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

      <Box sx={{ overflowX: 'auto' }}>
        <Box sx={{ minWidth: 'max-content' }}>
          {/* Column header row with master checkboxes */}
          <Stack
            direction="row"
            sx={{ alignItems: 'center', px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
          >
            <Typography
              variant="caption"
              sx={{ flexGrow: 1, minWidth: 160, fontWeight: 700, letterSpacing: '0.04em', color: 'text.secondary' }}
            >
              เมนูย่อย
            </Typography>
            {columns.map((col) => {
              const state = columnState(col.code);
              return (
                <Box key={col.code} sx={{ width: COL_W, textAlign: 'center', flexShrink: 0 }}>
                  <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700 }}>
                    {col.label}
                  </Typography>
                  {!isPage && state.relevant.length > 0 && (
                    <Checkbox
                      size="small"
                      sx={{ p: 0.25 }}
                      checked={state.all}
                      indeterminate={!state.all && state.some}
                      slotProps={{ input: { 'data-testid': `group-menu-access-all-${col.code.toLowerCase()}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }}
                      onChange={() => toggleColumn(col.code)}
                    />
                  )}
                </Box>
              );
            })}
          </Stack>

          {/* Rows */}
          {isPage ? (
            <AccessRow title="เข้าถึงหน้านี้" node={node} columns={columns} codes={codesOf(node.id)} onChange={onChange} last />
          ) : (
            leaves.map((leaf, i) => (
              <AccessRow
                key={leaf.id}
                title={leaf.name}
                node={leaf}
                columns={columns}
                codes={codesOf(leaf.id)}
                onChange={onChange}
                last={i === leaves.length - 1}
              />
            ))
          )}
        </Box>
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------

/** "เมนูที่เข้าถึงได้" — master/detail menu permission editor, one column per action. */
export default function MenuAccessSection({
  catalog,
  permissions,
  onChange,
  open,
  onToggle,
}: {
  /** The menu tree from `GET /group-permission/available-menus`. */
  catalog: GroupMenuNodeDto[];
  /** menu id → action codes */
  permissions: Record<string, string[]>;
  onChange: (node: GroupMenuNodeDto, codes: string[]) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const [selectedId, setSelectedId] = React.useState('');
  const codesOf = React.useCallback((id: string): string[] => permissions[id] ?? [], [permissions]);

  const selected = catalog.find((n) => n.id === selectedId) ?? catalog[0];
  const leaves = React.useMemo(() => allLeafNodes(catalog), [catalog]);
  const columns = React.useMemo(() => actionColumns(catalog), [catalog]);
  // `menus.icon` holds a MUI icon name; a menu without one gets a neutral tag.
  const railIcons = React.useMemo(
    () => new Map(catalog.map((node) => [node.id, resolveIcon(node.icon)])),
    [catalog],
  );

  // Total granted pages across every menu — shown in the detail header badge.
  const grantedTotal = leaves.filter((n) => codesOf(n.id).length > 0).length;
  const allView = leaves.length > 0 && grantedTotal === leaves.length;
  const allManage =
    leaves.length > 0 && leaves.every((n) => codesOf(n.id).length === offeredCodes(n).length);

  /** ดูได้ทุกหน้า (คงสิทธิ์เดิมไว้), จัดการได้ทุกหน้า หรือล้างทั้งหมด */
  const setAll = (mode: 'view' | 'manage' | 'none') =>
    leaves.forEach((n) => {
      if (mode === 'none') onChange(n, []);
      else if (mode === 'manage') onChange(n, offeredCodes(n));
      else onChange(n, [...codesOf(n.id), 'VIEW']);
    });

  return (
    <SectionAccordion
      icon={MenuOpenIcon}
      title="เมนูที่เข้าถึงได้"
      hint="เลือกเมนูด้านซ้าย แล้วติ๊กสิทธิ์ของแต่ละหน้า “ดู” = เห็นหน้านั้น “จัดการทั้งหมด” = ทำได้ทุกอย่าง ไม่ติ๊กเลย = กลุ่มนี้จะไม่เห็นหน้านั้น"
      expanded={open}
      onToggle={onToggle}
      testId="group-form-menu-section"
    >
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
      {/* Summary + bulk actions across every menu */}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
          กำหนดสิทธิ์แล้ว{' '}
          <Box component="span" sx={{ fontWeight: 700, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
            {grantedTotal}
          </Box>
          /{leaves.length} หน้า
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
            const levels = leafIdsOf(node).map((id) => levelOfCodes(codesOf(id)));
            return (
              <MenuRailItem
                key={node.id}
                node={node}
                icon={railIcons.get(node.id) ?? resolveIcon(null)}
                viewOnly={levels.filter((l) => l === 'view').length}
                manage={levels.filter((l) => l === 'manage').length}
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
            <MenuDetail
              node={selected}
              columns={columns}
              codesOf={codesOf}
              onChange={onChange}
              grantedTotal={grantedTotal}
            />
          )}
        </Box>
      </Box>
      </Box>
    </SectionAccordion>
  );
}
