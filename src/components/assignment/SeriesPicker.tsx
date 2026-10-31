'use client';

import * as React from 'react';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { softCard } from '@/theme/surfaces';
import { create as createSeries, listByCourse } from '@/services/evaluationSeriesService';
import type { EvaluationSeriesDto, SeriesScoreMethod } from '@/models';
import { errorMessage } from '@/utils/errorMessage';

/** ชุดการประเมินที่งานนี้เป็นวงรอบหนึ่ง — ปิดอยู่ = งานเดี่ยว ไม่นับรวมกับชุดใด */
export interface SeriesLinkValue {
  enabled: boolean;
  seriesId: string;
  roundNo: number;
  /** null = น้ำหนักปกติ (1) */
  weight: number | null;
}

export const EMPTY_SERIES_LINK: SeriesLinkValue = { enabled: false, seriesId: '', roundNo: 1, weight: null };

export const SCORE_METHOD_LABEL: Record<SeriesScoreMethod, string> = {
  WEIGHTED: 'เฉลี่ยถ่วงน้ำหนัก (%)',
  AVERAGE: 'เฉลี่ย (%)',
  SUM: 'รวมคะแนนดิบ',
};

export function seriesLinkFromAssignment(a: {
  series: { id: string } | null;
  round_no: number | null;
  weight: number | null;
}): SeriesLinkValue {
  return a.series
    ? { enabled: true, seriesId: a.series.id, roundNo: a.round_no ?? 1, weight: a.weight }
    : EMPTY_SERIES_LINK;
}

/** ค่าที่ส่งไป API — ปิดอยู่ส่ง null เพื่อนำออกจากชุด (ตอนแก้ไข) */
export function seriesLinkPayload(value: SeriesLinkValue) {
  return value.enabled
    ? { series_id: value.seriesId, round_no: value.roundNo, weight: value.weight }
    : { series_id: null, round_no: null, weight: null };
}

export function validSeriesLink(value: SeriesLinkValue, series: EvaluationSeriesDto | undefined) {
  if (!value.enabled) return true;
  if (!series || !Number.isSafeInteger(value.roundNo) || value.roundNo < 1) return false;
  if (series.total_rounds != null && value.roundNo > series.total_rounds) return false;
  return value.weight == null || (Number.isFinite(value.weight) && value.weight >= 0);
}

/** โหลดชุดการประเมินของรายวิชา — reload() หลังสร้างชุดใหม่ */
export function useCourseSeries(courseId: string | null) {
  const [loaded, setLoaded] = React.useState<{ key: string; series: EvaluationSeriesDto[] } | null>(null);
  const [revision, setRevision] = React.useState(0);
  const reload = React.useCallback(() => setRevision((r) => r + 1), []);
  const key = courseId ? `${courseId}:${revision}` : null;

  React.useEffect(() => {
    if (!courseId || !key) return;
    let active = true;
    listByCourse(courseId)
      .then((series) => { if (active) setLoaded({ key, series }); })
      .catch(() => { if (active) setLoaded({ key, series: [] }); });
    return () => { active = false; };
  }, [courseId, key]);

  const current = loaded && loaded.key === key ? loaded : null;
  return {
    // ระหว่าง reload ของรายวิชาเดิม แสดงรายการเดิมไว้ก่อน (ไม่ให้ช่องเลือกกระพริบว่าง)
    series: current?.series ?? (courseId && loaded?.key.startsWith(`${courseId}:`) ? loaded.series : []),
    loading: Boolean(courseId) && !current,
    reload,
  };
}

export function SeriesLinkSummary({ value, series }: { value: SeriesLinkValue; series: EvaluationSeriesDto | undefined }) {
  return (
    <Stack spacing={0.75}>
      <Typography variant="subtitle2">ชุดการประเมิน</Typography>
      <Typography variant="body2">
        {value.enabled && series
          ? `${series.name} · วงรอบที่ ${value.roundNo}${series.total_rounds ? ` จาก ${series.total_rounds}` : ''} · น้ำหนัก ${value.weight ?? 1}`
          : 'งานเดี่ยว ไม่นับรวมกับชุดการประเมินใด'}
      </Typography>
    </Stack>
  );
}

export default function SeriesPicker({
  courseId,
  value,
  onChange,
  series,
  loading,
  onCreated,
  /** วงรอบเดิมของงานนี้ (ตอนแก้ไข) — ใช้คงค่ารอบไว้เมื่อเลือกชุดเดิม */
  initial,
}: {
  courseId: string | null;
  value: SeriesLinkValue;
  onChange: (value: SeriesLinkValue) => void;
  series: EvaluationSeriesDto[];
  loading: boolean;
  onCreated: (created: EvaluationSeriesDto) => void;
  initial?: SeriesLinkValue;
}) {
  const [creating, setCreating] = React.useState(false);
  const selected = series.find((s) => s.id === value.seriesId);
  const valid = validSeriesLink(value, selected);

  const nextRoundOf = (s: EvaluationSeriesDto) =>
    initial?.enabled && initial.seriesId === s.id ? initial.roundNo : (s.latest_round_no ?? 0) + 1;

  const choose = (id: string) => {
    const s = series.find((item) => item.id === id);
    onChange({ ...value, seriesId: id, roundNo: s ? nextRoundOf(s) : 1 });
  };

  return (
    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>ชุดการประเมิน (หลายวงรอบ)</Typography>
          <FormControlLabel
            control={<Switch checked={value.enabled} disabled={!courseId} onChange={(_, checked) => onChange({ ...value, enabled: checked })} />}
            label="งานนี้เป็นวงรอบหนึ่งของชุดการประเมิน"
          />
          <Typography variant="body2" color="text.secondary">
            {courseId
              ? 'ใช้เมื่อต้องการรวมคะแนนหลายวงรอบ เช่น ประเมินทีม 4 วงรอบ — งานที่ไม่อยู่ในชุดจะไม่ถูกนับรวม'
              : 'เลือกรายวิชาก่อน'}
          </Typography>
        </Box>

        {value.enabled && courseId && (
          <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                required
                label="ชุดการประเมิน"
                value={value.seriesId}
                onChange={(e) => choose(e.target.value)}
                disabled={loading}
                error={!value.seriesId}
                helperText={loading ? 'กำลังโหลด…' : series.length === 0 ? 'รายวิชานี้ยังไม่มีชุดการประเมิน — สร้างใหม่ได้' : selected ? `${SCORE_METHOD_LABEL[selected.score_method]} · มีแล้ว ${selected.round_count} รอบ` : 'เลือกชุดการประเมิน'}
              >
                {series.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name} ({s.code}){s.total_rounds ? ` · ${s.round_count}/${s.total_rounds} รอบ` : ''}
                  </MenuItem>
                ))}
              </TextField>
              <Box sx={{ mt: 1 }}>
                <Button size="sm" variant="ghost" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
                  สร้างชุดการประเมินใหม่
                </Button>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <TextField
                fullWidth
                required
                type="number"
                label="วงรอบที่"
                value={Number.isNaN(value.roundNo) ? '' : value.roundNo}
                onChange={(e) => onChange({ ...value, roundNo: e.target.value === '' ? Number.NaN : Number(e.target.value) })}
                error={Boolean(value.seriesId) && !valid}
                helperText={selected?.total_rounds ? `ไม่เกิน ${selected.total_rounds}` : ' '}
                slotProps={{ htmlInput: { min: 1, step: 1 } }}
              />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="น้ำหนัก"
                value={value.weight ?? ''}
                placeholder="1"
                onChange={(e) => onChange({ ...value, weight: e.target.value === '' ? null : Number(e.target.value) })}
                helperText={selected?.score_method === 'WEIGHTED' ? 'ว่าง = 1' : 'ใช้เมื่อถ่วงน้ำหนัก'}
                slotProps={{ htmlInput: { min: 0, step: 0.5 } }}
              />
            </Grid>
          </Grid>
        )}
      </Stack>

      {creating && courseId && (
        <CreateSeriesDialog
          courseId={courseId}
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            onCreated(created);
            onChange({ ...value, enabled: true, seriesId: created.id, roundNo: 1 });
          }}
        />
      )}
    </Box>
  );
}

function CreateSeriesDialog({ courseId, onClose, onCreated }: {
  courseId: string;
  onClose: () => void;
  onCreated: (created: EvaluationSeriesDto) => void;
}) {
  const [name, setName] = React.useState('');
  const [code, setCode] = React.useState('');
  const [totalRounds, setTotalRounds] = React.useState<number | ''>(4);
  const [method, setMethod] = React.useState<SeriesScoreMethod>('WEIGHTED');
  const [saving, setSaving] = React.useState(false);
  const codeValid = /^[A-Za-z0-9_-]+$/.test(code.trim());
  const valid = name.trim() !== '' && codeValid && (totalRounds === '' || totalRounds >= 1);

  const submit = async () => {
    if (!valid) return;
    setSaving(true);
    try {
      const created = await createSeries({
        course_id: courseId,
        code: code.trim(),
        name: name.trim(),
        total_rounds: totalRounds === '' ? undefined : totalRounds,
        score_method: method,
      });
      onCreated(created);
    } catch (error) {
      await alert.error('สร้างชุดการประเมินไม่สำเร็จ', errorMessage(error, 'สร้างชุดการประเมินไม่สำเร็จ'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>สร้างชุดการประเมินใหม่</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField required label="ชื่อชุด" value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ประเมินทีม 4 วงรอบ" />
          <TextField
            required
            label="รหัสชุด"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="เช่น TEAM-ROUND"
            error={code !== '' && !codeValid}
            helperText="ภาษาอังกฤษ ตัวเลข - และ _ ห้ามซ้ำในรายวิชาเดียวกัน"
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              type="number"
              label="จำนวนวงรอบ"
              value={totalRounds}
              onChange={(e) => setTotalRounds(e.target.value === '' ? '' : Number(e.target.value))}
              helperText="ว่าง = ไม่จำกัด"
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
            />
            <TextField select fullWidth label="วิธีรวมคะแนน" value={method} onChange={(e) => setMethod(e.target.value as SeriesScoreMethod)}>
              {Object.entries(SCORE_METHOD_LABEL).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
            </TextField>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" onClick={submit} disabled={!valid || saving}>สร้าง</Button>
      </DialogActions>
    </Dialog>
  );
}
