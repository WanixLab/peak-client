'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Box,
  Card,
  CardContent,
  Divider,
  Grid,
  LinearProgress,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import RefreshIcon from '@mui/icons-material/Refresh';
import DonutLargeIcon from '@mui/icons-material/DonutLarge';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import RateReviewIcon from '@mui/icons-material/RateReview';
import GroupIcon from '@mui/icons-material/Group';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import PageHeader from '@/components/common/PageHeader';
import KpiCard from '@/components/common/KpiCard';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import DonutChart from '@/components/charts/DonutChart';
import TrendLineChart from '@/components/charts/TrendLineChart';
import CategoryBarChart from '@/components/charts/CategoryBarChart';
import RadialGauge from '@/components/charts/RadialGauge';
import { ACCENT } from '@/theme/accents';
import { SCORE_ENTRIES, SCORE_TERMS, EVAL_TYPE_META, type EvalType, type ScoreEntry } from '@/data/scores';
import { ASSIGNMENTS, type Assignment } from '@/data/formManagement';
import { TODAY, dateFmt } from '@/components/assignment/formKit';
import { ORGANIZATION, subjectByCode, facultyOfDepartment } from '@/data/academicData';

/**
 * แดชบอร์ดเชิงปฏิบัติการ (operations dashboard)
 *
 * หน้านี้ตอบคำถามเดียวคือ "ตอนนี้งานประเมินเดินไปถึงไหน และต้องรีบจัดการอะไร"
 * จึงแสดงเฉพาะตัวชี้วัดที่นำไปลงมือต่อได้ — ความคืบหน้า งานค้าง งานเลยกำหนด
 * ภาระของผู้ประเมิน และงานมอบหมายที่ต้องเร่ง — ส่วนคะแนนรายบุคคลอยู่ที่หน้า
 * "คะแนน" (`/score`) ไม่นำมาซ้ำที่นี่
 */

const DAY = 86_400_000;
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const EVAL_TYPES = Object.keys(EVAL_TYPE_META) as EvalType[];
const ASSIGNMENT_BY_ID = new Map(ASSIGNMENTS.map((a) => [a.id, a]));

/** subjectCode → คณะที่วิชานั้นสังกัด (คำนวณครั้งเดียว) */
const FACULTY_OF_SUBJECT = new Map<string, string | undefined>();
for (const code of new Set(SCORE_ENTRIES.map((e) => e.subjectCode))) {
  const deptId = subjectByCode(code)?.departmentId;
  FACULTY_OF_SUBJECT.set(code, deptId ? facultyOfDepartment(deptId)?.id : undefined);
}
const facultyOfEntry = (e: ScoreEntry) => FACULTY_OF_SUBJECT.get(e.subjectCode);

/** จำนวนวันจนถึงกำหนดส่ง (ติดลบ = เลยกำหนด) เทียบกับวันอ้างอิงของระบบ */
const daysToDue = (a: Assignment) => Math.ceil((new Date(a.dueDate).getTime() - TODAY.getTime()) / DAY);

/** วันจันทร์ของสัปดาห์ที่ ISO date นั้นตกอยู่ — ใช้จัดกลุ่มยอดส่งรายสัปดาห์ */
function weekStart(iso: string): number {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** จุดสีของคำอธิบายกราฟ + ป้ายกำกับ + ค่า */
function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography variant="body2" sx={{ flexGrow: 1 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {value}
      </Typography>
    </Stack>
  );
}

/** การ์ดหัวข้อพร้อมคำอธิบายมุมขวา ใช้ครอบกราฟและรายการทุกบล็อกในหน้านี้ */
function SectionCard({
  title,
  caption,
  children,
}: {
  title: string;
  caption?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {caption && (
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'right', flexShrink: 0 }}>
              {caption}
            </Typography>
          )}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

/** ข้อความว่างมาตรฐาน ใช้เมื่อผลลัพธ์ของตัวกรองไม่มีข้อมูล */
function EmptyState({ height, text }: { height: number; text: string }) {
  return (
    <Box sx={{ height, display: 'grid', placeItems: 'center' }}>
      <Typography color="text.secondary">{text}</Typography>
    </Box>
  );
}

/** งานมอบหมายหนึ่งรายการในรายการ "ต้องเร่งดำเนินการ" */
interface UrgentItem {
  assignment: Assignment;
  total: number;
  submitted: number;
  pending: number;
  days: number;
}

/** แถวงานเร่งด่วน: ชื่องาน ป้ายสถานะกำหนดส่ง และแถบความคืบหน้า */
function UrgentRow({ item }: { item: UrgentItem }) {
  const theme = useTheme();
  const { assignment: a, total, submitted, pending, days } = item;
  const overdue = days < 0;
  const soon = days >= 0 && days <= 7;
  const color = overdue ? ACCENT.red : soon ? ACCENT.amber : ACCENT.blue;
  const dueLabel = overdue
    ? `เลยกำหนด ${-days} วัน`
    : days === 0
      ? 'ครบกำหนดวันนี้'
      : `อีก ${days} วัน`;
  const progress = pct(submitted, total);

  return (
    <Stack spacing={1} sx={{ px: 1.25, py: 1.25, borderRadius: 2, '&:hover': { bgcolor: 'action.hover' } }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {a.title}
          </Typography>
          <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}>
            <Chip size="sm" label={a.subjectCode} color={ACCENT.slate} variant="outlined" />
            <Chip size="sm" label={EVAL_TYPE_META[a.type].label} color={EVAL_TYPE_META[a.type].color} />
            <Chip size="sm" label={dueLabel} color={color} variant={overdue ? 'solid' : 'soft'} />
          </Stack>
        </Box>
        <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {submitted}/{total}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ค้าง {pending}
          </Typography>
        </Stack>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={progress}
        sx={{
          height: 6,
          borderRadius: 5,
          bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.24 : 0.14),
          '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 5 },
        }}
      />
    </Stack>
  );
}

export default function DashboardPage() {
  const [faculty, setFaculty] = React.useState('all');
  const [term, setTerm] = React.useState('all');
  const [evalType, setEvalType] = React.useState('all');
  const [refreshedAt, setRefreshedAt] = React.useState<Date | null>(null);

  React.useEffect(() => setRefreshedAt(new Date()), []);

  // งานประเมินทั้งหมดที่อยู่ในขอบเขตของตัวกรองปัจจุบัน — เป็นฐานของทุกตัวเลขในหน้า
  const entries = React.useMemo(
    () =>
      SCORE_ENTRIES.filter(
        (e) =>
          (faculty === 'all' || facultyOfEntry(e) === faculty) &&
          (term === 'all' || e.term === term) &&
          (evalType === 'all' || e.evalType === evalType),
      ),
    [faculty, term, evalType],
  );

  // งานมอบหมายที่มีงานประเมินอยู่ในขอบเขต พร้อมยอดส่ง/ค้างเฉพาะในขอบเขตนั้น
  const assignmentStats = React.useMemo(() => {
    const byId = new Map<string, { total: number; submitted: number }>();
    for (const e of entries) {
      const s = byId.get(e.assignmentId) ?? { total: 0, submitted: 0 };
      s.total += 1;
      if (e.status === 'submitted') s.submitted += 1;
      byId.set(e.assignmentId, s);
    }
    return Array.from(byId.entries()).flatMap(([id, s]) => {
      const assignment = ASSIGNMENT_BY_ID.get(id);
      if (!assignment) return [];
      return [{ assignment, ...s, pending: s.total - s.submitted, days: daysToDue(assignment) }];
    });
  }, [entries]);

  const agg = React.useMemo(() => {
    const total = entries.length;
    const submitted = entries.filter((e) => e.status === 'submitted').length;
    // งานค้างจะ "เลยกำหนด" หรือ "ใกล้ครบกำหนด" ตามวันครบกำหนดของงานมอบหมายต้นทาง
    let overdue = 0;
    let dueSoon = 0;
    for (const s of assignmentStats) {
      if (s.pending === 0) continue;
      if (s.days < 0) overdue += s.pending;
      else if (s.days <= 7) dueSoon += s.pending;
    }
    const pendingEvaluators = new Set(entries.filter((e) => e.status === 'pending').map((e) => e.evaluator));
    return {
      total,
      submitted,
      pending: total - submitted,
      progress: pct(submitted, total),
      overdue,
      dueSoon,
      activeAssignments: assignmentStats.filter((s) => s.assignment.status === 'active').length,
      pendingEvaluators: pendingEvaluators.size,
      evaluators: new Set(entries.map((e) => e.evaluator)).size,
      targets: new Set(entries.map((e) => e.target)).size,
      subjects: new Set(entries.map((e) => e.subjectCode)).size,
    };
  }, [entries, assignmentStats]);

  // เรียงงานที่ต้องเร่ง: เลยกำหนดมากที่สุดก่อน แล้วจึงใกล้ครบกำหนด และงานที่คืบหน้าน้อย
  const urgent = React.useMemo(
    () =>
      assignmentStats
        .filter((s) => s.pending > 0)
        .sort((a, b) => a.days - b.days || b.pending - a.pending)
        .slice(0, 5),
    [assignmentStats],
  );

  // ยอดงานที่ส่งรายสัปดาห์ ย้อนหลัง 8 สัปดาห์จากวันอ้างอิง
  const weeklySubmissions = React.useMemo(() => {
    const counts = new Map<number, number>();
    for (const e of entries) {
      if (!e.submittedAt) continue;
      const w = weekStart(e.submittedAt);
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    const thisWeek = weekStart(TODAY.toISOString());
    return Array.from({ length: 8 }, (_, i) => {
      const start = thisWeek - (7 - i) * 7 * DAY;
      return { label: dateFmt.format(new Date(start)).replace(/\s\d{4}$/, ''), value: counts.get(start) ?? 0 };
    });
  }, [entries]);

  // ความคืบหน้าตามรายวิชา (% ที่ส่งแล้ว) เรียงจากช้าที่สุดขึ้นก่อน เพื่อให้เห็นจุดที่ต้องตาม
  const progressBySubject = React.useMemo(() => {
    const codes = Array.from(new Set(entries.map((e) => e.subjectCode)));
    return codes
      .map((code) => {
        const list = entries.filter((e) => e.subjectCode === code);
        const value = pct(list.filter((e) => e.status === 'submitted').length, list.length);
        return { label: code, value, color: value >= 80 ? ACCENT.green : value >= 50 ? ACCENT.amber : ACCENT.red };
      })
      .sort((a, b) => a.value - b.value);
  }, [entries]);

  // ผู้ประเมินที่มีงานค้างมากที่สุด — ใช้ตัดสินใจว่าจะไปเร่งหรือกระจายงานให้ใคร
  const evaluatorLoad = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      if (e.status !== 'pending') continue;
      counts.set(e.evaluator, (counts.get(e.evaluator) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [entries]);

  // สัดส่วนงานตามรูปแบบการประเมิน
  const evalTypeSegments = React.useMemo(
    () =>
      EVAL_TYPES.map((t) => ({
        label: EVAL_TYPE_META[t].label,
        value: entries.filter((e) => e.evalType === t).length,
        color: EVAL_TYPE_META[t].color,
      })).filter((s) => s.value > 0),
    [entries],
  );

  const facultyOptions = [
    { value: 'all', label: 'ทุกคณะ' },
    ...ORGANIZATION.map((f) => ({ value: f.id, label: f.name })),
  ];
  const filtersActive = faculty !== 'all' || term !== 'all' || evalType !== 'all';
  const maxWeekly = Math.max(...weeklySubmissions.map((p) => p.value), 1);

  return (
    <Stack spacing={3}>
      <PageHeader
        title="แดชบอร์ด"
        description="ภาพรวมการดำเนินงานประเมิน — เน้นงานที่ค้าง เลยกำหนด และผู้ที่ต้องติดตาม"
        actions={
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              อัปเดต {refreshedAt ? refreshedAt.toLocaleTimeString('th-TH') : '—'}
            </Typography>
            <Button variant="soft" color={ACCENT.violet} startIcon={RefreshIcon} onClick={() => setRefreshedAt(new Date())}>
              รีเฟรช
            </Button>
          </Stack>
        }
      />

      <FilterBar
        filters={[
          { key: 'faculty', label: 'คณะ', value: faculty, onChange: setFaculty, minWidth: 220, options: facultyOptions },
          {
            key: 'term',
            label: 'เทอม',
            value: term,
            onChange: setTerm,
            minWidth: 140,
            options: [{ value: 'all', label: 'ทุกเทอม' }, ...SCORE_TERMS.map((t) => ({ value: t, label: t }))],
          },
          {
            key: 'evalType',
            label: 'รูปแบบ',
            value: evalType,
            onChange: setEvalType,
            minWidth: 160,
            options: [
              { value: 'all', label: 'ทุกรูปแบบ' },
              ...EVAL_TYPES.map((t) => ({ value: t, label: EVAL_TYPE_META[t].label })),
            ],
          },
        ]}
        onReset={() => {
          setFaculty('all');
          setTerm('all');
          setEvalType('all');
        }}
        active={filtersActive}
        actions={
          <Typography variant="caption" color="text.secondary">
            {agg.total.toLocaleString()} งานประเมินในมุมมองนี้
          </Typography>
        }
      />

      {/* ตัวชี้วัดหลัก — ทุกใบเป็นตัวเลขที่นำไปลงมือต่อได้ */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="ความคืบหน้ารวม"
            value={`${agg.progress}%`}
            icon={DonutLargeIcon}
            color={ACCENT.violet}
            caption={`ส่งแล้ว ${agg.submitted}/${agg.total} งาน`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="งานค้างประเมิน"
            value={agg.pending}
            icon={PendingActionsIcon}
            color={ACCENT.amber}
            caption={`กระจายอยู่กับผู้ประเมิน ${agg.pendingEvaluators} คน`}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="เลยกำหนดส่ง"
            value={agg.overdue}
            icon={ReportProblemIcon}
            color={ACCENT.red}
            caption={agg.overdue > 0 ? 'ต้องติดตามด่วน' : 'ไม่มีงานเลยกำหนด'}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="ครบกำหนดใน 7 วัน"
            value={agg.dueSoon}
            icon={ScheduleIcon}
            color={ACCENT.pink}
            caption={`อ้างอิงวันที่ ${dateFmt.format(TODAY)}`}
          />
        </Grid>
      </Grid>

      {/* ตัวชี้วัดรอง — ขนาดของงานที่กำลังดูแลอยู่ */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard variant="compact" label="งานมอบหมายที่ดำเนินอยู่" value={agg.activeAssignments} icon={AssignmentIndIcon} color={ACCENT.blue} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard variant="compact" label="ผู้ประเมิน" value={agg.evaluators} icon={RateReviewIcon} color={ACCENT.violet} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard variant="compact" label="ผู้ถูกประเมิน" value={agg.targets} icon={GroupIcon} color={ACCENT.cyan} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard variant="compact" label="รายวิชา" value={agg.subjects} icon={MenuBookIcon} color={ACCENT.green} />
        </Grid>
      </Grid>

      {/* ความคืบหน้ารวม + งานที่ต้องเร่งดำเนินการ */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <SectionCard title="ความคืบหน้าการประเมิน" caption={`${agg.submitted}/${agg.total}`}>
            <RadialGauge value={agg.progress} label="ส่งแล้ว" color={ACCENT.violet} height={240} />
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              <LegendRow color={ACCENT.green} label="ส่งแล้ว" value={String(agg.submitted)} />
              <LegendRow color={ACCENT.amber} label="รอประเมิน" value={String(agg.pending)} />
              <Divider />
              <LegendRow color={ACCENT.red} label="เลยกำหนด" value={String(agg.overdue)} />
            </Stack>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <SectionCard
            title="ต้องเร่งดำเนินการ"
            caption={
              <MuiLink
                component={Link}
                href="/evaluation/assignment"
                underline="hover"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  fontSize: 13,
                  fontWeight: 600,
                  color: ACCENT.violet,
                }}
              >
                ดูงานมอบหมายทั้งหมด
                <ArrowOutwardIcon sx={{ fontSize: 14 }} />
              </MuiLink>
            }
          >
            {urgent.length > 0 ? (
              <Stack divider={<Divider flexItem />}>
                {urgent.map((item) => (
                  <UrgentRow key={item.assignment.id} item={item} />
                ))}
              </Stack>
            ) : (
              <EmptyState height={280} text="ไม่มีงานค้างในมุมมองนี้" />
            )}
          </SectionCard>
        </Grid>
      </Grid>

      {/* จังหวะการส่งงาน + ภาระของผู้ประเมิน */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <SectionCard title="ยอดส่งงานรายสัปดาห์" caption="ย้อนหลัง 8 สัปดาห์">
            <TrendLineChart points={weeklySubmissions} color={ACCENT.blue} min={0} max={maxWeekly} height={288} />
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <SectionCard title="ผู้ประเมินที่มีงานค้างมากที่สุด" caption="จำนวนงาน">
            {evaluatorLoad.length > 0 ? (
              <CategoryBarChart data={evaluatorLoad} color={ACCENT.amber} horizontal height={288} />
            ) : (
              <EmptyState height={288} text="ทุกคนส่งงานครบแล้ว" />
            )}
          </SectionCard>
        </Grid>
      </Grid>

      {/* ความคืบหน้ารายวิชา + สัดส่วนตามรูปแบบการประเมิน */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <SectionCard title="ความคืบหน้าตามรายวิชา" caption="เรียงจากวิชาที่ช้าที่สุด">
            {progressBySubject.length > 0 ? (
              <CategoryBarChart data={progressBySubject} color={ACCENT.blue} max={100} valueSuffix="%" height={300} />
            ) : (
              <EmptyState height={300} text="ไม่มีข้อมูลในมุมมองนี้" />
            )}
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <SectionCard title="สัดส่วนตามรูปแบบการประเมิน">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: 'center' }}>
              <DonutChart segments={evalTypeSegments} centerValue={agg.total} centerLabel="งาน" />
              <Stack spacing={1.25} sx={{ flexGrow: 1, width: '100%' }}>
                {evalTypeSegments.map((s) => (
                  <LegendRow key={s.label} color={s.color} label={s.label} value={String(s.value)} />
                ))}
                <Divider />
                <LegendRow color="transparent" label="รวม" value={String(agg.total)} />
              </Stack>
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <CheckCircleIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
        <Typography variant="caption" color="text.secondary">
          สรุปจากงานประเมินจริงในระบบ · ดูผลคะแนนรายบุคคลได้ที่หน้า “คะแนน” · เชื่อมต่อ API รายงานเพื่อแสดงผลแบบเรียลไทม์
        </Typography>
      </Stack>
    </Stack>
  );
}
