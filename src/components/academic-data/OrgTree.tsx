'use client';

import * as React from 'react';
import { Avatar, Box, Collapse, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import BusinessIcon from '@mui/icons-material/Business';
import GroupsIcon from '@mui/icons-material/Groups';
import PeopleIcon from '@mui/icons-material/People';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import type { OrgUnit } from '@/data/academicData';
import type { DepartmentCountDto } from '@/models';
import { CATEGORY_COLORS } from '@/config';
import { uiPx } from '@/lib/fontScale';

/** ยอดนับรายภาควิชา (key = department id) จาก `GET /faculties/with-departments/summary` */
export type DepartmentCounts = Map<string, DepartmentCountDto>;

/** จำนวนนักศึกษาทั้งหมดใต้หน่วยงาน (รวมภาควิชาลูก) */
const countStudents = (unit: OrgUnit, counts: DepartmentCounts): number =>
  (unit.kind === 'department' ? counts.get(unit.id)?.student_count ?? 0 : 0) +
  (unit.children?.reduce((sum, child) => sum + countStudents(child, counts), 0) ?? 0);

interface OrgTreeProps {
  units: OrgUnit[];
  counts: DepartmentCounts;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  /** ไม่ส่ง = ซ่อนปุ่มแก้ไข (ผู้ใช้ไม่มีสิทธิ์ MANAGE) */
  onEdit?: (unit: OrgUnit) => void;
  /** ไม่ส่ง = ซ่อนปุ่มลบ (ผู้ใช้ไม่มีสิทธิ์ MANAGE) */
  onDelete?: (unit: OrgUnit) => void;
  /** แก้/ลบหน่วยงานนี้ได้หรือไม่ (ขอบเขตกลุ่มสิทธิ์) — ไม่ส่ง = ได้ทุกหน่วยงาน */
  canModify?: (unit: OrgUnit) => boolean;
}

function OrgTreeNode({
  unit,
  depth,
  counts,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  canModify,
}: Omit<OrgTreeProps, "units"> & { unit: OrgUnit; depth: number }) {
  const modifiable = canModify ? canModify(unit) : true;
  const hasChildren = Boolean(unit.children?.length);
  const isOpen = expanded.has(unit.id);
  const isFaculty = unit.kind === 'faculty';
  const accent = isFaculty ? ACCENT.violet : ACCENT.blue;

  return (
    <Box>
      <Stack
        direction="row"
        spacing={1.5}
        onClick={hasChildren ? () => onToggle(unit.id) : undefined}
        // หาแถวด้วยชื่อหน่วยงาน: getByTestId('organization-faculty-row').filter({ hasText })
        data-testid={isFaculty ? 'organization-faculty-row' : 'organization-department-row'}
        aria-expanded={hasChildren ? isOpen : undefined}
        sx={{
          alignItems: 'center',
          py: 1,
          pr: 1,
          pl: 1 + depth * 3,
          borderRadius: 1.25,
          cursor: hasChildren ? 'pointer' : 'default',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Box
          sx={{ width: 24, display: 'flex', justifyContent: 'center', color: 'text.secondary' }}
        >
          {hasChildren ? (
            isOpen ? (
              <ExpandMoreIcon fontSize="small" />
            ) : (
              <ChevronRightIcon fontSize="small" />
            )
          ) : null}
        </Box>
        <Avatar
          variant="rounded"
          sx={{
            width: uiPx(36),
            height: uiPx(36),
            borderRadius: 2.25,
            bgcolor: alpha(accent, 0.12),
            color: accent,
          }}
        >
          {isFaculty ? <BusinessIcon fontSize="small" /> : <GroupsIcon fontSize="small" />}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography sx={{ fontWeight: isFaculty ? 600 : 500 }} noWrap data-testid="organization-unit-name">
            {unit.name}
          </Typography>
        </Box>
        {!isFaculty && (
          <Chip
            size="sm"
            variant="plain"
            icon={MenuBookIcon}
            color={CATEGORY_COLORS.info.COURSE_COUNT}
            label={`${counts.get(unit.id)?.course_count ?? 0} วิชา`}
            testId="organization-unit-course-count"
          />
        )}
        <Chip
          size="sm"
          variant="plain"
          icon={PeopleIcon}
          color={accent}
          label={`${countStudents(unit, counts)} คน`}
          testId="organization-unit-student-count"
        />
        {onEdit && modifiable && (
          <Tooltip title="แก้ไข">
            <IconButton
              size="small"
              data-testid="organization-unit-edit-button"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(unit);
              }}
              sx={{
                color: 'text.secondary',
                '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {onDelete && modifiable && (
          <Tooltip title="ลบ">
            <IconButton
              size="small"
              data-testid="organization-unit-delete-button"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(unit);
              }}
              sx={{
                color: 'error.main',
                '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) },
              }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {hasChildren && (
        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          {unit.children!.map((child) => (
            <OrgTreeNode
              key={child.id}
              unit={child}
              depth={depth + 1}
              counts={counts}
              expanded={expanded}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
              canModify={canModify}
            />
          ))}
        </Collapse>
      )}
    </Box>
  );
}

/** โครงสร้างองค์กรแบบต้นไม้ (คณะ → ภาควิชา) พร้อมปุ่มแก้ไข/ลบ */
export default function OrgTree({ units, counts, expanded, onToggle, onEdit, onDelete, canModify }: OrgTreeProps) {
  return (
    <Stack>
      {units.map((unit) => (
        <OrgTreeNode
          key={unit.id}
          unit={unit}
          depth={0}
          counts={counts}
          expanded={expanded}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
          canModify={canModify}
        />
      ))}
    </Stack>
  );
}
