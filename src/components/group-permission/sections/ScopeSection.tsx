'use client';

import * as React from 'react';
import { Box, Checkbox, Stack, Switch, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import PublicIcon from '@mui/icons-material/PublicOutlined';
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined';
import SectionAccordion from '../SectionAccordion';
import Chip from '@/components/common/Chip';
import { softCard } from '@/theme/surfaces';
import type { FacultyWithDepartments } from '@/models';
import { CATEGORY_COLORS } from '@/config';

// ---------------------------------------------------------------------------
// One faculty card: header (whole-faculty toggle + count) + department grid.
// ---------------------------------------------------------------------------

function FacultyCard({
  faculty,
  facChecked,
  departmentIds,
  onToggleFaculty,
  onToggleDepartment,
}: {
  faculty: FacultyWithDepartments;
  facChecked: boolean;
  departmentIds: string[];
  onToggleFaculty: (id: string) => void;
  onToggleDepartment: (id: string) => void;
}) {
  const deps = faculty.departments;
  const selCount = facChecked ? deps.length : deps.filter((d) => departmentIds.includes(d.id)).length;
  const active = facChecked || selCount > 0;

  return (
    <Box
      sx={{
        borderRadius: 1.25,
        border: '1px solid',
        borderColor: active ? 'primary.main' : 'divider',
        overflow: 'hidden',
        transition: 'border-color .15s ease',
      }}
    >
      {/* Faculty header — toggles the whole faculty */}
      <Stack
        direction="row"
        spacing={1}
        data-testid="group-scope-faculty-toggle"
        onClick={() => onToggleFaculty(faculty.id)}
        sx={(theme) => ({
          alignItems: 'center',
          px: 1.5,
          py: 1.25,
          cursor: 'pointer',
          bgcolor: active ? alpha(theme.palette.primary.main, 0.06) : 'action.hover',
          transition: 'background-color .15s ease',
        })}
      >
        <Checkbox
          size="small"
          sx={{ p: 0 }}
          checked={facChecked}
          indeterminate={!facChecked && selCount > 0}
        />
        <AccountBalanceIcon fontSize="small" sx={{ color: active ? 'primary.main' : 'text.disabled' }} />
        <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: 700 }} noWrap>
          {faculty.name}
        </Typography>
        <Chip
          size="sm"
          variant={active ? 'soft' : 'outlined'}
          color={active ? CATEGORY_COLORS.info.HIGHLIGHT : CATEGORY_COLORS.info.EMPTY}
          label={`${selCount}/${deps.length} สาขา`}
        />
      </Stack>

      {/* Departments grid */}
      <Box
        sx={{
          p: 1.5,
          pt: 1,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1,
        }}
      >
        {deps.length === 0 && (
          <Typography variant="caption" color="text.secondary">
            คณะนี้ยังไม่มีสาขา — ขอบเขตเก็บเป็นคู่ คณะ+สาขา จึงยังกำหนดให้กลุ่มไม่ได้
          </Typography>
        )}
        {deps.map((dep) => {
          const depChecked = facChecked || departmentIds.includes(dep.id);
          return (
            <Stack
              key={dep.id}
              direction="row"
              spacing={1}
              data-testid="group-scope-department-toggle"
              onClick={() => !facChecked && onToggleDepartment(dep.id)}
              sx={(theme) => ({
                alignItems: 'center',
                p: 1,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: depChecked ? alpha(theme.palette.primary.main, 0.4) : 'divider',
                bgcolor: depChecked ? alpha(theme.palette.primary.main, 0.05) : 'transparent',
                cursor: facChecked ? 'default' : 'pointer',
                opacity: facChecked ? 0.65 : 1,
                transition: 'background-color .12s ease, border-color .12s ease',
                '&:hover': facChecked ? {} : { borderColor: 'primary.main' },
              })}
            >
              <Checkbox size="small" sx={{ p: 0, pointerEvents: 'none' }} checked={depChecked} disabled={facChecked} slotProps={{ input: { 'data-testid': 'group-scope-department-checkbox' } as React.InputHTMLAttributes<HTMLInputElement> }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap>
                  {dep.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {dep.code}
                </Typography>
              </Box>
            </Stack>
          );
        })}
      </Box>
    </Box>
  );
}

function ScopePicker({
  faculties,
  allScope,
  facultyIds,
  departmentIds,
  onToggleAll,
  onToggleFaculty,
  onToggleDepartment,
}: {
  faculties: FacultyWithDepartments[];
  allScope: boolean;
  facultyIds: string[];
  departmentIds: string[];
  onToggleAll: (v: boolean) => void;
  onToggleFaculty: (id: string) => void;
  onToggleDepartment: (id: string) => void;
}) {
  return (
    <Stack spacing={2}>
      {/* All-access tile */}
      <Stack
        direction="row"
        spacing={1.5}
        onClick={() => onToggleAll(!allScope)}
        sx={(theme) => ({
          alignItems: 'center',
          p: 1.5,
          borderRadius: 1.25,
          cursor: 'pointer',
          border: '1px solid',
          borderColor: allScope ? 'primary.main' : 'divider',
          bgcolor: allScope ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
          transition: 'background-color .15s ease, border-color .15s ease',
        })}
      >
        <Box
          sx={(theme) => ({
            display: 'grid',
            placeItems: 'center',
            width: 40,
            height: 40,
            flexShrink: 0,
            borderRadius: '50%',
            bgcolor: alpha(theme.palette.primary.main, allScope ? 0.15 : 0.08),
            color: 'primary.main',
          })}
        >
          <PublicIcon fontSize="small" />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            เข้าถึงได้ทุกคณะ / ทุกสาขา
          </Typography>
          <Typography variant="caption" color="text.secondary">
            เปิดให้กลุ่มนี้เห็นข้อมูลทุกคณะและทุกสาขาในระบบ
          </Typography>
        </Box>
        <Switch
          checked={allScope}
          slotProps={{ input: { 'data-testid': 'group-scope-all-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onToggleAll(e.target.checked)}
        />
      </Stack>

      {!allScope && (
        <Stack spacing={1.5}>
          <Typography variant="caption" color="text.secondary">
            เลือกทั้งคณะ (ครอบคลุมทุกสาขาในคณะ) หรือเจาะจงเฉพาะบางสาขา — สมาชิกจะเห็นเฉพาะที่เลือกไว้
          </Typography>
          {faculties.map((fac) => (
            <FacultyCard
              key={fac.id}
              faculty={fac}
              facChecked={facultyIds.includes(fac.id)}
              departmentIds={departmentIds}
              onToggleFaculty={onToggleFaculty}
              onToggleDepartment={onToggleDepartment}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}

/** "ขอบเขตการเข้าถึง (คณะ/สาขา)" — faculty / department scope picker. */
export default function ScopeSection({
  faculties,
  allScope,
  facultyIds,
  departmentIds,
  onToggleAll,
  onToggleFaculty,
  onToggleDepartment,
  open,
  onToggle,
}: {
  /** Faculties with their departments nested (`groupDepartmentsByFaculty`). */
  faculties: FacultyWithDepartments[];
  allScope: boolean;
  facultyIds: string[];
  departmentIds: string[];
  onToggleAll: (v: boolean) => void;
  onToggleFaculty: (id: string) => void;
  onToggleDepartment: (id: string) => void;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <SectionAccordion icon={AccountTreeIcon} title="ขอบเขตการเข้าถึง (คณะ/สาขา)" expanded={open} onToggle={onToggle} testId="group-form-scope-section">
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
        <ScopePicker
          faculties={faculties}
          allScope={allScope}
          facultyIds={facultyIds}
          departmentIds={departmentIds}
          onToggleAll={onToggleAll}
          onToggleFaculty={onToggleFaculty}
          onToggleDepartment={onToggleDepartment}
        />
      </Box>
    </SectionAccordion>
  );
}
