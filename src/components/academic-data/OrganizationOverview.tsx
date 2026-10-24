"use client";

import * as React from 'react';
import { Alert, Box, Card, CircularProgress, Collapse, Divider, Grid, IconButton, Stack, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreRounded';
import AccountTreeIcon from '@mui/icons-material/AccountTreeOutlined';
import BusinessIcon from '@mui/icons-material/BusinessOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleIcon from '@mui/icons-material/PeopleOutlined';
import KpiCard from '@/components/common/KpiCard';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import type { CourseSummaryDto, FacultyWithDepartmentsDto } from '@/models';
import * as courseService from '@/services/courseService';
import { errorMessage } from '@/utils/errorMessage';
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
  /** null = คณะนี้ยังไม่มีภาควิชา */
  departments: TreeDepartment[] | null;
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
        const departments = faculty.departments ?? [];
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

/**
 * การ์ดสรุปคณะ / ภาควิชาในระบบ — ใช้ในหน้ารายการปีการศึกษา
 * เรียก 2 เส้น: รายการคณะพร้อมภาควิชา (`GET /faculties/with-departments`) และยอดรวม (`GET /courses/summary`)
 */
export default function OrganizationOverview({ actions }: { actions?: React.ReactNode }) {
  const { items, status, error, reload } = useOrganization();
  const [summary, setSummary] = React.useState<CourseSummaryDto | null>(null);
  const [summaryError, setSummaryError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    let current = true;
    courseService.summary()
      .then((result) => { if (current) { setSummary(result); setSummaryError(null); } })
      .catch((reason: unknown) => { if (current) setSummaryError(errorMessage(reason)); });
    return () => { current = false; };
  }, [attempt]);
  const departmentCount = items.reduce((total, faculty) => total + (faculty.departments?.length ?? 0), 0);

  return (
    <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}>
        <Box>
          <Typography variant="subtitle2">คณะ / ภาควิชาในระบบ</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>เพิ่มคณะหรือภาควิชาได้จากหน้าเพิ่ม / แก้ไขปีการศึกษา หรือหน้าโครงสร้างองค์กร</Typography>
        </Box>
        {actions}
      </Stack>
      <Divider sx={{ mb: 2 }} />
      {status === 'failed' && <Alert severity="error" sx={{ mb: 2 }} action={<Button size="sm" variant="ghost" onClick={reload}>ลองใหม่</Button>}>{error}</Alert>}
      {summaryError && <Alert severity="error" sx={{ mb: 2 }} action={<Button size="sm" variant="ghost" onClick={() => setAttempt((n) => n + 1)}>ลองใหม่</Button>}>โหลดยอดไม่สำเร็จ: {summaryError}</Alert>}
      {(status === 'idle' || status === 'loading') && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={28} /></Box>}
      {status === 'succeeded' && (
        <Stack spacing={2.5}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="คณะ" value={items.length} icon={BusinessIcon} color={ACCENT.violet} /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="สาขา" value={departmentCount} icon={AccountTreeIcon} color={ACCENT.blue} /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="นักศึกษาทั้งหมด" value={summary?.total_students ?? '—'} icon={PeopleIcon} color={ACCENT.green} /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="วิชาทั้งหมด" value={summary?.total_courses ?? '—'} icon={MenuBookIcon} color={ACCENT.amber} /></Grid>
          </Grid>
          <OverviewList items={items} summary={summary} />
        </Stack>
      )}
    </Card>
  );
}

const countChips = (students: number, courses: number) => <>
  <Chip size="sm" variant="plain" color={ACCENT.green} icon={PeopleIcon} label={`${students} คน`} />
  <Chip size="sm" variant="plain" color={ACCENT.amber} icon={MenuBookIcon} label={`${courses} วิชา`} />
</>;

/** คณะ → ภาควิชา พร้อมยอดนักศึกษา/รายวิชา (ยอดคณะ = ผลรวมของภาควิชาที่สังกัด) — ยอดยังไม่มาก็แสดงแค่โครงสร้าง */
function OverviewList({ items, summary }: { items: FacultyWithDepartmentsDto[]; summary: CourseSummaryDto | null }) {
  const tree = React.useMemo(() => {
    if (!summary) return items;
    const counts = new Map(summary.departments.map((row) => [row.department_id, row]));
    return items.map((faculty) => {
      const departments = (faculty.departments ?? []).map((department) => {
        const row = counts.get(department.id);
        return { ...department, students: row?.student_count ?? 0, courses: row?.course_count ?? 0 };
      });
      const total = (key: 'students' | 'courses') => departments.reduce((sum, department) => sum + department[key], 0);
      return {
        ...faculty,
        detail: countChips(total('students'), total('courses')),
        departments: departments.length
          ? departments.map((department) => ({ ...department, detail: countChips(department.students, department.courses) }))
          : null,
      };
    });
  }, [items, summary]);
  return <FacultyTree faculties={tree} />;
}
