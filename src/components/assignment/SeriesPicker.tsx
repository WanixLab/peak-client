'use client';

import * as React from 'react';
import {
  Box,
  ButtonBase,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import type { SvgIconComponent } from '@mui/icons-material';
import Button from '@/components/common/Button';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { create as createSeries, listByCourse } from '@/services/evaluationSeriesService';
import type { EvaluationSeriesDto, SeriesScoreMethod } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { fieldHelperSx, fieldLabelSx } from './formKit';

/** ชุดการประเมินที่งานนี้เป็นครั้งหนึ่ง — ปิดอยู่ = งานเดี่ยว ไม่นับรวมกับชุดใด */
export interface SeriesLinkValue {
  enabled: boolean;
  seriesId: string;
  roundNo: number;
  /** null = น้ำหนักปกติ (1) */
  weight: number | null;
}

export const EMPTY_SERIES_LINK: SeriesLinkValue = { enabled: false, seriesId: '', roundNo: 1, weight: null };

export const SCORE_METHOD_LABEL: Record<SeriesScoreMethod, string> = {
  SUM: 'ผลรวมคะแนน',
  AVERAGE: 'ค่าเฉลี่ยคะแนน (%)',
  WEIGHTED_SUM: 'ผลรวมถ่วงน้ำหนัก',
  WEIGHTED: 'ค่าเฉลี่ยถ่วงน้ำหนัก (%)',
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
    <Stack spacing={0.5}>
      <Typography variant="subtitle2">ชุดการประเมิน</Typography>
      <Typography variant="body2">
        {value.enabled && series
          ? `${series.name} ครั้งที่ ${value.roundNo}${series.total_rounds ? ` จาก ${series.total_rounds}` : ''} น้ำหนัก ${value.weight ?? 1}`
          : 'งานเดี่ยว ไม่นับรวมกับชุดการประเมินใด'}
      </Typography>
    </Stack>
  );
}

type Mode = 'none' | 'existing' | 'new';

function ModeOption({ icon: Icon, title, description, selected, disabled, onClick }: {
  icon: SvgIconComponent;
  title: string;
  description: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: '100%',
        height: '100%',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        textAlign: 'left',
        gap: 1.25,
        p: 1.5,
        borderRadius: 1.25,
        border: '1px solid',
        borderColor: selected ? ACCENT.violet : 'divider',
        bgcolor: selected ? alpha(ACCENT.violet, 0.05) : 'background.paper',
        opacity: disabled ? 0.55 : 1,
        transition: 'border-color .15s ease, background-color .15s ease',
        '&:hover': { borderColor: disabled ? 'divider' : alpha(ACCENT.violet, 0.5) },
      }}
    >
      <Icon sx={{ fontSize: 22, mt: 0.25, color: selected ? ACCENT.violet : 'text.secondary' }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant={selected ? 'subtitle2' : 'body2'} sx={{ color: selected ? ACCENT.violet : 'text.primary' }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">{description}</Typography>
      </Box>
    </ButtonBase>
  );
}

/**
 * ผูกงานนี้เข้ากับชุดการประเมิน (ประเมินกลุ่มเดิมหลายครั้งแล้วรวมคะแนน)
 * เลือกได้ 3 แบบ: งานเดี่ยว / เพิ่มในชุดที่มีอยู่ / สร้างชุดใหม่ในหน้านี้เลย
 */
export default function SeriesPicker({
  courseId,
  value,
  onChange,
  series,
  loading,
  onCreated,
  /** ครั้งเดิมของงานนี้ (ตอนแก้ไข) — ใช้คงค่าครั้งไว้เมื่อเลือกชุดเดิม */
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
  const [creatingMode, setCreatingMode] = React.useState(false);
  const mode: Mode = creatingMode ? 'new' : value.enabled ? 'existing' : 'none';
  const selected = series.find((s) => s.id === value.seriesId);
  const roundValid = validSeriesLink(value, selected);

  const nextRoundOf = (s: EvaluationSeriesDto) =>
    initial?.enabled && initial.seriesId === s.id ? initial.roundNo : (s.latest_round_no ?? 0) + 1;

  const setMode = (next: Mode) => {
    setCreatingMode(next === 'new');
    if (next === 'none') onChange({ ...value, enabled: false });
    if (next === 'existing') {
      const first = selected ?? (series.length === 1 ? series[0] : undefined);
      onChange({ ...value, enabled: true, seriesId: first?.id ?? '', roundNo: first ? nextRoundOf(first) : 1 });
    }
    if (next === 'new') onChange({ ...value, enabled: false });
  };

  const choose = (id: string) => {
    const s = series.find((item) => item.id === id);
    onChange({ ...value, enabled: true, seriesId: id, roundNo: s ? nextRoundOf(s) : 1 });
  };

  if (!courseId) {
    return (
      <Box>
        <Typography variant="subtitle2">ชุดการประเมิน</Typography>
        <Typography variant="body2" color="text.secondary">เลือกรายวิชาก่อน จึงจะเพิ่มงานนี้เข้าชุดการประเมินได้</Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      <Box>
        <Typography variant="subtitle2">ชุดการประเมิน</Typography>
        <Typography variant="body2" color="text.secondary">
          ใช้เมื่อประเมินผู้ถูกประเมินกลุ่มเดิมหลายครั้ง และต้องการรวมคะแนนทุกครั้งเข้าด้วยกัน
        </Typography>
      </Box>

      <Grid container spacing={1.25} role="radiogroup" aria-label="ชุดการประเมิน">
        <Grid size={{ xs: 12, sm: 4 }}>
          <ModeOption
            icon={DescriptionOutlinedIcon}
            title="งานเดี่ยว"
            description="คิดคะแนนเฉพาะงานนี้"
            selected={mode === 'none'}
            onClick={() => setMode('none')}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <ModeOption
            icon={FolderOpenOutlinedIcon}
            title="เพิ่มในชุดที่มีอยู่"
            description={loading ? 'กำลังโหลด…' : series.length ? `รายวิชานี้มี ${series.length} ชุด` : 'รายวิชานี้ยังไม่มีชุด'}
            selected={mode === 'existing'}
            disabled={!loading && series.length === 0}
            onClick={() => setMode('existing')}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <ModeOption
            icon={CreateNewFolderOutlinedIcon}
            title="สร้างชุดใหม่"
            description="ตั้งชื่อชุดและวิธีรวมคะแนน"
            selected={mode === 'new'}
            onClick={() => setMode('new')}
          />
        </Grid>
      </Grid>

      {mode === 'existing' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl fullWidth required error={!value.seriesId}>
              <FormLabel sx={fieldLabelSx}>ชุดการประเมิน</FormLabel>
              <Select
                value={value.seriesId}
                onChange={(e) => choose(e.target.value)}
                disabled={loading}
                displayEmpty
                renderValue={(id) => series.find((s) => s.id === id)?.name ?? (
                  <Typography component="span" color="text.disabled">เลือกชุดการประเมิน</Typography>
                )}
              >
                {series.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    <Box>
                      <Typography variant="body2">{s.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {s.code}, ประเมินแล้ว {s.round_count}{s.total_rounds ? ` จาก ${s.total_rounds}` : ''} ครั้ง
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText sx={fieldHelperSx}>
                {selected
                  ? `รวมคะแนนแบบ${SCORE_METHOD_LABEL[selected.score_method]} ประเมินแล้ว ${selected.round_count}${selected.total_rounds ? ` จาก ${selected.total_rounds}` : ''} ครั้ง`
                  : 'เลือกชุดที่งานนี้เป็นส่วนหนึ่ง'}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <FormControl fullWidth required error={Boolean(value.seriesId) && !roundValid}>
              <FormLabel sx={fieldLabelSx}>ครั้งที่</FormLabel>
              <OutlinedInput
                type="number"
                value={Number.isNaN(value.roundNo) ? '' : value.roundNo}
                onChange={(e) => onChange({ ...value, roundNo: e.target.value === '' ? Number.NaN : Number(e.target.value) })}
                inputProps={{ min: 1, step: 1 }}
              />
              <FormHelperText sx={fieldHelperSx}>
                {selected?.total_rounds ? `ไม่เกิน ${selected.total_rounds}` : 'ระบบเสนอครั้งถัดไปให้'}
              </FormHelperText>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <FormControl fullWidth>
              <FormLabel sx={fieldLabelSx}>น้ำหนัก</FormLabel>
              <OutlinedInput
                type="number"
                value={value.weight ?? ''}
                placeholder="1"
                onChange={(e) => onChange({ ...value, weight: e.target.value === '' ? null : Number(e.target.value) })}
                inputProps={{ min: 0, step: 0.5 }}
              />
              <FormHelperText sx={fieldHelperSx}>
                {selected?.score_method === 'WEIGHTED' || selected?.score_method === 'WEIGHTED_SUM' ? 'เว้นว่าง = 1' : 'ใช้เฉพาะแบบถ่วงน้ำหนัก'}
              </FormHelperText>
            </FormControl>
          </Grid>
        </Grid>
      )}

      {mode === 'new' && (
        <CreateSeriesForm
          courseId={courseId}
          onCancel={() => setMode(series.length ? 'existing' : 'none')}
          onCreated={(created) => {
            setCreatingMode(false);
            onCreated(created);
            onChange({ ...value, enabled: true, seriesId: created.id, roundNo: 1 });
          }}
        />
      )}
    </Stack>
  );
}

/** สร้างชุดการประเมินในหน้าเดียวกัน แทนการเปิดหน้าต่างใหม่ */
function CreateSeriesForm({ courseId, onCancel, onCreated }: {
  courseId: string;
  onCancel: () => void;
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
    let created: EvaluationSeriesDto | null = null;
    let failure: unknown = null;
    try {
      created = await createSeries({
        course_id: courseId,
        code: code.trim(),
        name: name.trim(),
        total_rounds: totalRounds === '' ? undefined : totalRounds,
        score_method: method,
      });
    } catch (error) {
      failure = error;
    } finally {
      setSaving(false);
    }
    if (created) onCreated(created);
    else await alert.error('สร้างชุดการประเมินไม่สำเร็จ', errorMessage(failure, 'สร้างชุดการประเมินไม่สำเร็จ'));
  };

  return (
    <Stack spacing={2}>
      <PageLoadingOverlay open={saving} title="กำลังสร้างชุดการประเมิน" description="กรุณารอสักครู่" />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <FormControl fullWidth required>
            <FormLabel sx={fieldLabelSx}>ชื่อชุด</FormLabel>
            <OutlinedInput value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น ประเมินความก้าวหน้าโครงงาน" />
            <FormHelperText sx={fieldHelperSx}>ชื่อที่แสดงในหน้าผลคะแนน</FormHelperText>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <FormControl fullWidth required error={code !== '' && !codeValid}>
            <FormLabel sx={fieldLabelSx}>รหัสชุด</FormLabel>
            <OutlinedInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="เช่น PROGRESS" />
            <FormHelperText sx={fieldHelperSx}>ภาษาอังกฤษ ตัวเลข - หรือ _ และไม่ซ้ำในรายวิชา</FormHelperText>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <FormControl fullWidth>
            <FormLabel sx={fieldLabelSx}>จำนวนครั้งที่ประเมิน</FormLabel>
            <OutlinedInput
              type="number"
              value={totalRounds}
              onChange={(e) => setTotalRounds(e.target.value === '' ? '' : Number(e.target.value))}
              inputProps={{ min: 1, step: 1 }}
            />
            <FormHelperText sx={fieldHelperSx}>เว้นว่าง = ไม่จำกัดจำนวนครั้ง</FormHelperText>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <FormControl fullWidth>
            <FormLabel sx={fieldLabelSx}>วิธีรวมคะแนน</FormLabel>
            <Select value={method} onChange={(e) => setMethod(e.target.value as SeriesScoreMethod)}>
              {Object.entries(SCORE_METHOD_LABEL).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
            </Select>
            <FormHelperText sx={fieldHelperSx}>ใช้คิดคะแนนรวมของทุกครั้งในชุดนี้</FormHelperText>
          </FormControl>
        </Grid>
      </Grid>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseRoundedIcon} disabled={saving} onClick={onCancel}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} startIcon={AddRoundedIcon} loading={saving} disabled={!valid} onClick={() => void submit()}>
          สร้างชุดการประเมิน
        </Button>
      </Stack>
    </Stack>
  );
}
