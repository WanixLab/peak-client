"use client";

import * as React from 'react';
import { Box, Collapse, IconButton, Stack, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreRounded';
import AccountTreeIcon from '@mui/icons-material/AccountTreeOutlined';
import BusinessIcon from '@mui/icons-material/BusinessOutlined';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import type { FacultyWithDepartmentsDto } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  fetchFacultiesWithDepartments,
  selectDepartments,
  selectFaculties,
  selectFacultiesWithDepartments,
  selectOrganizationError,
  selectOrganizationStatus,
} from '@/redux/slices/organizationSlice';

/**
 * คณะพร้อมภาควิชาจาก redux (`GET /faculties/with-departments` เส้นเดียว) — โหลดใหม่ทุกครั้งที่
 * component mount ให้เห็นข้อมูลล่าสุดใน DB; `faculties` / `departments` แบบแบนไว้ใช้กับฟอร์มและการเช็กซ้ำ
 */
export function useOrganization() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectFacultiesWithDepartments);
  const faculties = useAppSelector(selectFaculties);
  const departments = useAppSelector(selectDepartments);
  const status = useAppSelector(selectOrganizationStatus);
  const error = useAppSelector(selectOrganizationError);
  React.useEffect(() => {
    void dispatch(fetchFacultiesWithDepartments());
  }, [dispatch]);
  const reload = () => void dispatch(fetchFacultiesWithDepartments());
  return { items, faculties, departments, status, error, reload };
}

// --- tree ---------------------------------------------------------------------

interface TreeDepartment {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  /** รายละเอียดชิดขวาของแถว เช่น ยอดนักศึกษา / รายวิชา */
  detail?: React.ReactNode;
}

interface TreeFaculty extends TreeDepartment {
  /** [] = คณะนี้ยังไม่มีภาควิชา */
  departments: TreeDepartment[];
}

/** ระยะจากขอบบนของแถวถึงกึ่งกลางชิปรหัส — จุดที่เส้นแขนงเชื่อมเข้าแถว */
const BRANCH_Y = 14;

/** คณะ → ภาควิชา / สาขา แบบต้นไม้ไล่ลงมา (อ่านอย่างเดียว) — คณะเปิดไว้เป็นค่าเริ่มต้น กดเพื่อพับได้ */
function FacultyTree({ faculties }: { faculties: TreeFaculty[] }) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const toggle = (id: string) => setCollapsed((previous) => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  if (faculties.length === 0) return <Typography variant="body2" color="text.secondary">ยังไม่มีคณะในระบบ</Typography>;
  return (
    <Stack spacing={1.5}>
      {faculties.map((faculty) => {
        const open = !collapsed.has(faculty.id);
        const departments = faculty.departments;
        const hasChildren = departments.length > 0;
        return (
          <Box key={faculty.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 1.5 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
              <IconButton size="small" disabled={!hasChildren} onClick={() => toggle(faculty.id)}
                aria-label={open ? `พับ ${faculty.name}` : `ขยาย ${faculty.name}`} aria-expanded={hasChildren ? open : undefined}
                sx={{ p: 0.25, mt: '1px', visibility: hasChildren ? 'visible' : 'hidden' }}>
                {open ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
              </IconButton>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.75 }}>
                  <Chip size="sm" variant="plain" color={ACCENT.violet} icon={BusinessIcon} label={faculty.code} />
                  <Typography variant="body2" sx={{ fontWeight: 600, flex: 1, minWidth: 160 }}>{faculty.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{departments.length} สาขา</Typography>
                  {faculty.detail}
                </Stack>
                {faculty.description && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{faculty.description}</Typography>}
              </Box>
            </Stack>
            {hasChildren ? (
              <Collapse in={open} timeout="auto" unmountOnExit>
                {/* เส้นแขนงเริ่มใต้ปุ่มพับ (กึ่งกลาง ~12px จากขอบซ้าย) */}
                <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, ml: '12px' }}>
                  {departments.map((department, index) => {
                    const last = index === departments.length - 1;
                    return (
                      <Box component="li" key={department.id} sx={{
                        position: 'relative', pl: 3, py: 0.75,
                        // เส้นตั้ง: ลากถึงแถวถัดไป ยกเว้นแถวสุดท้ายหยุดที่แขนงของตัวเอง
                        '&::before': { content: '""', position: 'absolute', left: 0, top: 0, height: last ? `calc(${BRANCH_Y}px + 6px)` : '100%', borderLeft: 1, borderColor: 'divider' },
                        '&::after': { content: '""', position: 'absolute', left: 0, top: `calc(${BRANCH_Y}px + 6px)`, width: 16, borderTop: 1, borderColor: 'divider' },
                      }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                          <Chip size="sm" variant="plain" color={ACCENT.blue} icon={AccountTreeIcon} label={department.code} />
                          <Typography variant="body2" sx={{ flex: 1, minWidth: 160 }}>{department.name}</Typography>
                          {department.detail}
                        </Stack>
                        {department.description && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{department.description}</Typography>}
                      </Box>
                    );
                  })}
                </Box>
              </Collapse>
            ) : (
              <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5, ml: 4 }}>ยังไม่มีภาควิชา / สาขา</Typography>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}

/** รายการคณะพร้อมภาควิชาของแต่ละคณะ (อ่านอย่างเดียว) */
export function OrganizationList({ items }: { items: FacultyWithDepartmentsDto[] }) {
  return <FacultyTree faculties={items} />;
}
