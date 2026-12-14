'use client';

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import {
  Alert,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Slider,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ReportProblemOutlined';
import HourglassTopOutlinedIcon from '@mui/icons-material/HourglassTopOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import PageSkeleton, { type PageSkeletonVariant } from '@/components/common/PageSkeleton';
import { NotFoundView, ServerErrorView } from '@/components/common/ErrorPages';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import CleaningServicesOutlinedIcon from '@mui/icons-material/CleaningServicesOutlined';
import PageHeader from '@/components/common/PageHeader';
import ErrorScreen from '@/components/common/ErrorScreen';
import InlineAlert from '@/components/common/InlineAlert';
import SectionHeader from '@/components/common/SectionHeader';
import DatePickerField from '@/components/common/DatePickerField';
import Button from '@/components/common/Button';
import { appToast, type ToastPosition, type ToastSeverity, type ToastVariant } from '@/components/common/AppToast';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { ACCENT } from '@/theme/accents';
import { appConfig } from '@/config';
import { useSession } from '@/hooks/useSession';
import { useDevToolsSettings } from '@/components/layout/DevToolsBanner';
import {
  DEV_TOOLS_DEFAULTS,
  canUseDevTools,
  writeDevTools,
  type DevDataMode,
  type DevLatency,
  type DevToolsSettings,
} from '@/lib/devTools';
import {
  DEFAULT_FONT_SCALE,
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  writeFontScale,
} from '@/lib/fontScale';
import { useFontScale } from '@/hooks/useFontScale';
import { clearCachedPermission } from '@/lib/permissionCache';
import * as auditLogService from '@/services/auditLogService';
import type { LogPurgeSummary, LogPurgeTarget } from '@/services/auditLogService';

const DAY = 86_400_000;
const PRESETS: { label: string; days: number | null }[] = [
  { label: 'เก่ากว่า 7 วัน', days: 7 },
  { label: 'เก่ากว่า 30 วัน', days: 30 },
  { label: 'เก่ากว่า 90 วัน', days: 90 },
  { label: 'ทั้งหมด', days: null },
];

function SettingsCard({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) {
  return (
    <Card variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={2.5}>
        <SectionHeader title={title} meta={meta} />
        {children}
      </Stack>
    </Card>
  );
}

const percent = (scale: number) => `${Math.round(scale * 100)}%`;
const FONT_SCALE_MARKS = [FONT_SCALE_MIN, 1, 1.15, FONT_SCALE_MAX].map((value) => ({ value, label: percent(value) }));

function FontScaleSettings() {
  const scale = useFontScale();

  return (
    <SettingsCard title="ขนาดตัวอักษรทั้งระบบ" meta="มีผลทุกหน้าทันที เฉพาะเบราว์เซอร์นี้">
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { sm: 'center' } }}>
        <Typography variant="h5" sx={{ fontWeight: 700, minWidth: 72 }} data-testid="dev-tools-font-scale-value">
          {percent(scale)}
        </Typography>
        <Box sx={{ flexGrow: 1, maxWidth: 480, px: 2 }}>
          <Slider
            value={scale}
            min={FONT_SCALE_MIN}
            max={FONT_SCALE_MAX}
            step={FONT_SCALE_STEP}
            marks={FONT_SCALE_MARKS}
            onChange={(_, value) => writeFontScale(value)}
            aria-label="ขนาดตัวอักษรทั้งระบบ"
            getAriaValueText={percent}
            data-testid="dev-tools-font-scale"
          />
        </Box>
        <Button
          variant="outlined"
          color={ACCENT.gray}
          disabled={scale === DEFAULT_FONT_SCALE}
          onClick={() => writeFontScale(null)}
          data-testid="dev-tools-font-scale-reset"
        >
          คืนค่าเริ่มต้น
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        ถ้าต้องการให้ทุกคนเห็นขนาดเดียวกัน ให้แก้ค่า fontScale ใน src/config/theme/theme.config.json
      </Typography>
    </SettingsCard>
  );
}

function ApiSimulation() {
  const settings = useDevToolsSettings();
  const update = (patch: Partial<DevToolsSettings>) => writeDevTools({ ...settings, ...patch });

  return (
    <SettingsCard title="จำลองการตอบกลับ API" meta="มีผลเฉพาะเบราว์เซอร์นี้ ไม่กระทบ auth และสิทธิ์">
      <Stack spacing={1}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>ข้อมูลที่ได้รับ</Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={settings.dataMode}
          onChange={(_, v: DevDataMode | null) => v && update({ dataMode: v })}
          data-testid="dev-tools-data-mode"
        >
          <ToggleButton value="normal">ปกติ</ToggleButton>
          <ToggleButton value="empty">ไม่มีข้อมูล (empty state)</ToggleButton>
          <ToggleButton value="error">จำลอง error 500</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary">
          ไม่มีข้อมูล: ทุก list ว่าง และตัวเลขเป็น 0 แต่โครงสร้าง response คงเดิม
        </Typography>
      </Stack>

      <Stack spacing={1}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>ความเร็วการโหลด</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={settings.latency}
            onChange={(_, v: DevLatency | null) => v && update({ latency: v })}
            data-testid="dev-tools-latency"
          >
            <ToggleButton value="none">ปกติ</ToggleButton>
            <ToggleButton value="delay">หน่วงเวลา</ToggleButton>
            <ToggleButton value="hang">โหลดค้าง (ดู skeleton)</ToggleButton>
          </ToggleButtonGroup>
          {settings.latency === 'delay' && (
            <TextField
              select
              size="small"
              label="หน่วง"
              value={settings.delayMs}
              onChange={(e) => update({ delayMs: Number(e.target.value) })}
              sx={{ minWidth: 140 }}
            >
              {[1000, 3000, 5000, 10000].map((ms) => (
                <MenuItem key={ms} value={ms}>{ms / 1000} วินาที</MenuItem>
              ))}
            </TextField>
          )}
        </Stack>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
        <TextField
          size="small"
          label="เฉพาะ path ที่มีคำว่า"
          placeholder="เช่น /students (ว่าง = ทุก API)"
          value={settings.pathFilter}
          onChange={(e) => update({ pathFilter: e.target.value })}
          sx={{ minWidth: 280 }}
          data-testid="dev-tools-path-filter"
        />
        <FormControlLabel
          control={
            <Switch
              checked={settings.includeMutations}
              onChange={(e) => update({ includeMutations: e.target.checked })}
            />
          }
          label="รวมคำสั่งบันทึก/แก้ไข/ลบ (POST, PUT, PATCH, DELETE)"
        />
      </Stack>

      <Stack direction="row" spacing={1.5}>
        <Button variant="solid" startIcon={RefreshIcon} onClick={() => window.location.reload()}>
          โหลดหน้าใหม่
        </Button>
        <Button
          variant="outlined"
          color={ACCENT.gray}
          onClick={() => writeDevTools(DEV_TOOLS_DEFAULTS)}
          data-testid="dev-tools-reset"
        >
          คืนค่าเริ่มต้น
        </Button>
      </Stack>
    </SettingsCard>
  );
}

const TOAST_SEVERITIES: { value: ToastSeverity; label: string; color: string; sample: string; detail: string }[] = [
  { value: 'error', label: 'ข้อผิดพลาด', color: ACCENT.red, sample: 'หมดเวลาเชื่อมต่อ', detail: 'เซิร์ฟเวอร์ไม่ตอบกลับ กรุณาลองใหม่อีกครั้ง' },
  { value: 'success', label: 'สำเร็จ', color: ACCENT.green, sample: 'บันทึกข้อมูลเรียบร้อยแล้ว', detail: 'ระบบอัปเดตข้อมูลล่าสุดให้แล้ว' },
  { value: 'warning', label: 'คำเตือน', color: ACCENT.amber, sample: 'มีข้อมูลบางส่วนยังไม่ครบ', detail: 'กรุณาตรวจสอบช่องที่มีเครื่องหมาย * ก่อนบันทึก' },
  { value: 'info', label: 'ข้อมูล', color: ACCENT.blue, sample: 'ระบบมีเวอร์ชันใหม่', detail: 'โหลดหน้าใหม่เพื่อใช้งานเวอร์ชันล่าสุด' },
];

const TOAST_POSITIONS: { value: ToastPosition; label: string }[] = [
  { value: 'top-left', label: 'บนซ้าย' },
  { value: 'top-center', label: 'กลางบน' },
  { value: 'top-right', label: 'บนขวา' },
  { value: 'bottom-left', label: 'ล่างซ้าย' },
  { value: 'bottom-center', label: 'กลางล่าง' },
  { value: 'bottom-right', label: 'ล่างขวา' },
];

function ToastPlayground() {
  const [position, setPosition] = React.useState<ToastPosition>('top-center');
  const [variant, setVariant] = React.useState<ToastVariant>('soft');
  const [duration, setDuration] = React.useState(5000);
  const [withDescription, setWithDescription] = React.useState(true);
  const [customTitle, setCustomTitle] = React.useState('');
  const [customDescription, setCustomDescription] = React.useState('');
  const [withAction, setWithAction] = React.useState(false);

  const fire = (severity: ToastSeverity, title: string, detail: string) =>
    appToast.show({
      severity,
      title: customTitle.trim() || title,
      position,
      variant,
      duration,
      description: withDescription ? customDescription.trim() || detail : undefined,
      action: withAction ? { label: 'ลองใหม่', onClick: () => appToast.success('กดปุ่มแล้ว', { position }) } : undefined,
      testId: `dev-tools-toast-${severity}`,
    });

  return (
    <SettingsCard title="ทดสอบ Toast" meta="การแจ้งเตือนลอยจาก components/common/AppToast">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' }, flexWrap: 'wrap', rowGap: 2 }}>
        <TextField select size="small" label="ตำแหน่ง" value={position} onChange={(e) => setPosition(e.target.value as ToastPosition)} sx={{ minWidth: 160 }} data-testid="dev-tools-toast-position">
          {TOAST_POSITIONS.map((p) => (
            <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
          ))}
        </TextField>
        <ToggleButtonGroup exclusive size="small" value={variant} onChange={(_, v: ToastVariant | null) => v && setVariant(v)}>
          <ToggleButton value="soft">Soft</ToggleButton>
          <ToggleButton value="solid">Solid</ToggleButton>
          <ToggleButton value="outlined">Outlined</ToggleButton>
        </ToggleButtonGroup>
        <TextField select size="small" label="แสดงนาน" value={duration} onChange={(e) => setDuration(Number(e.target.value))} sx={{ minWidth: 140 }}>
          {[3000, 5000, 10000].map((ms) => (
            <MenuItem key={ms} value={ms}>{ms / 1000} วินาที</MenuItem>
          ))}
          <MenuItem value={Infinity}>จนกว่าจะปิด</MenuItem>
        </TextField>
        <FormControlLabel control={<Switch checked={withDescription} onChange={(e) => setWithDescription(e.target.checked)} />} label="มีคำอธิบาย" />
        <FormControlLabel control={<Switch checked={withAction} onChange={(e) => setWithAction(e.target.checked)} />} label="มีปุ่ม action" />
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField size="small" label="หัวข้อ" placeholder="ว่าง = ใช้ข้อความตัวอย่าง" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} sx={{ flex: 1 }} data-testid="dev-tools-toast-title" />
        <TextField size="small" label="คำอธิบาย" placeholder="ว่าง = ใช้คำอธิบายตัวอย่าง" value={customDescription} disabled={!withDescription} onChange={(e) => setCustomDescription(e.target.value)} sx={{ flex: 2 }} data-testid="dev-tools-toast-description" />
      </Stack>

      <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        {TOAST_SEVERITIES.map((s) => (
          <Button
            key={s.value}
            variant="soft"
            color={s.color}
            startIcon={NotificationsActiveOutlinedIcon}
            onClick={() => fire(s.value, s.sample, s.detail)}
            data-testid={`dev-tools-toast-fire-${s.value}`}
          >
            {s.label}
          </Button>
        ))}
        <Button variant="outlined" color={ACCENT.gray} onClick={() => appToast.dismiss()} data-testid="dev-tools-toast-dismiss">
          ปิดทั้งหมด
        </Button>
      </Stack>
    </SettingsCard>
  );
}

function LogCleanup() {
  const [from, setFrom] = React.useState<Date | null>(null);
  const [to, setTo] = React.useState<Date | null>(() => new Date(Date.now() - 30 * DAY));
  const [target, setTarget] = React.useState<LogPurgeTarget>('all');
  const [summary, setSummary] = React.useState<LogPurgeSummary | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const range = React.useMemo(
    () => ({ from: from?.toISOString(), to: to?.toISOString(), target }),
    [from, to, target],
  );

  React.useEffect(() => {
    let alive = true;
    auditLogService
      .purgeSummary(range)
      .then((s) => {
        if (!alive) return;
        setSummary(s);
        setError(null);
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : 'โหลดจำนวน log ไม่สำเร็จ'));
    return () => {
      alive = false;
    };
  }, [range]);

  const count = summary ? (target === 'audit' ? summary.audit : target === 'auth' ? summary.auth : summary.audit + summary.auth) : 0;

  const runPurge = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await auditLogService.purge(range);
      setDone(`ลบแล้ว: audit log ${result.audit.toLocaleString()} รายการ, auth log ${result.auth.toLocaleString()} รายการ`);
      setSummary(await auditLogService.purgeSummary(range));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ลบ log ไม่สำเร็จ');
    } finally {
      setLoading(false);
      setConfirmOpen(false);
    }
  };

  return (
    <SettingsCard title="ล้างข้อมูล log" meta="ลบ audit log และ auth log ตามช่วงเวลา (เฉพาะ ADMIN)">
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            size="sm"
            variant="soft"
            onClick={() => {
              setFrom(null);
              setTo(p.days === null ? null : new Date(Date.now() - p.days * DAY));
            }}
          >
            {p.label}
          </Button>
        ))}
      </Stack>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <DatePickerField value={from} onChange={setFrom} withTime placeholder="ตั้งแต่ (ว่าง = แรกสุด)" testId="dev-tools-log-from" />
        <DatePickerField value={to} onChange={setTo} withTime minDate={from} placeholder="ถึง (ว่าง = ปัจจุบัน)" testId="dev-tools-log-to" />
        <TextField
          select
          size="small"
          label="ประเภท log"
          value={target}
          onChange={(e) => setTarget(e.target.value as LogPurgeTarget)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="all">ทั้งหมด</MenuItem>
          <MenuItem value="audit">Audit log</MenuItem>
          <MenuItem value="auth">Auth log (เข้าสู่ระบบ)</MenuItem>
        </TextField>
      </Stack>

      {summary && (
        <Typography variant="body2" color="text.secondary" data-testid="dev-tools-log-summary">
          ในช่วงนี้มี audit log {summary.audit.toLocaleString()} รายการ และ auth log {summary.auth.toLocaleString()} รายการ
        </Typography>
      )}
      {error && <ToastMessage message={error} />}
      {done && <Alert severity="success" onClose={() => setDone(null)}>{done}</Alert>}

      <Stack direction="row">
        <Button
          variant="solid"
          color={ACCENT.red}
          startIcon={DeleteSweepOutlinedIcon}
          disabled={!summary || count === 0}
          onClick={() => setConfirmOpen(true)}
          data-testid="dev-tools-log-purge"
        >
          ลบ {count.toLocaleString()} รายการ
        </Button>
      </Stack>

      <Dialog open={confirmOpen} onClose={() => !loading && setConfirmOpen(false)}>
        <DialogTitle>ยืนยันการลบ log</DialogTitle>
        <DialogContent>
          <Typography>
            จะลบ log {count.toLocaleString()} รายการอย่างถาวร กู้คืนไม่ได้ ต้องการดำเนินการต่อหรือไม่
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" color={ACCENT.gray} disabled={loading} onClick={() => setConfirmOpen(false)}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.red} loading={loading} onClick={() => void runPurge()} data-testid="dev-tools-log-purge-confirm">
            ลบถาวร
          </Button>
        </DialogActions>
      </Dialog>
    </SettingsCard>
  );
}

type PreviewKind = '404' | '500' | 'overlay' | PageSkeletonVariant;

const PREVIEWS: { kind: PreviewKind; title: string; description: string; icon: SvgIconComponent; color: string }[] = [
  { kind: '404', title: 'หน้า 404', description: 'ไม่พบหน้าที่ต้องการ', icon: SearchOffOutlinedIcon, color: ACCENT.blue },
  { kind: '500', title: 'หน้า 500', description: 'ระบบขัดข้อง', icon: ErrorOutlineIcon, color: ACCENT.red },
  { kind: 'overlay', title: 'Loading overlay', description: 'ฉากบังระหว่างบันทึก (4 วินาที)', icon: HourglassTopOutlinedIcon, color: ACCENT.violet },
  { kind: 'list', title: 'Skeleton รายการ', description: 'หน้าตาราง/รายการ', icon: ViewListOutlinedIcon, color: ACCENT.teal },
  { kind: 'dashboard', title: 'Skeleton แดชบอร์ด', description: 'หน้าสรุปและกราฟ', icon: DashboardOutlinedIcon, color: ACCENT.amber },
  { kind: 'form', title: 'Skeleton ฟอร์ม', description: 'หน้ากรอกข้อมูล', icon: ArticleOutlinedIcon, color: ACCENT.pink },
];

function ScreenPreviews() {
  const [open, setOpen] = React.useState<PreviewKind | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const show = (kind: PreviewKind) => {
    setOpen(kind);
    if (kind === 'overlay') timer.current = setTimeout(() => setOpen(null), 4_000);
  };

  const dialogKind = open && open !== 'overlay' ? open : null;

  return (
    <SettingsCard title="ดูตัวอย่างหน้าจอ" meta="กดเพื่อเปิดดูบนหน้านี้ได้ทันที">
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
        }}
      >
        {PREVIEWS.map(({ kind, title, description, icon: Icon, color }) => (
          <ButtonBase
            key={kind}
            onClick={() => show(kind)}
            data-testid={`dev-tools-preview-${kind}`}
            sx={{
              p: 2,
              gap: 1.5,
              borderRadius: 2,
              justifyContent: 'flex-start',
              textAlign: 'left',
              border: 1,
              borderColor: 'divider',
              transition: 'all .15s',
              '&:hover': { borderColor: color, bgcolor: alpha(color, 0.06), transform: 'translateY(-1px)' },
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 1.5,
                display: 'grid',
                placeItems: 'center',
                color,
                bgcolor: alpha(color, 0.12),
              }}
            >
              <Icon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{title}</Typography>
              <Typography variant="body2" color="text.secondary">{description}</Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>

      <PageLoadingOverlay
        open={open === 'overlay'}
        testId="dev-tools-overlay-preview"
        title="ตัวอย่าง Loading overlay"
        description="ปิดเองใน 4 วินาที"
      />

      <Dialog fullScreen open={Boolean(dialogKind)} onClose={() => setOpen(null)}>
        <IconButton
          onClick={() => setOpen(null)}
          aria-label="ปิดตัวอย่าง"
          data-testid="dev-tools-preview-close"
          sx={{ position: 'fixed', top: 16, right: 16, zIndex: 10, bgcolor: 'background.paper', boxShadow: 2, '&:hover': { bgcolor: 'background.paper' } }}
        >
          <CloseIcon />
        </IconButton>
        <Box sx={{ minHeight: '100%', bgcolor: 'background.default', p: dialogKind === '404' || dialogKind === '500' ? 0 : { xs: 2, md: 3 } }}>
          {dialogKind === '404' && <NotFoundView />}
          {dialogKind === '500' && <ServerErrorView onRetry={() => setOpen(null)} />}
          {dialogKind && dialogKind !== '404' && dialogKind !== '500' && <PageSkeleton variant={dialogKind} />}
        </Box>
      </Dialog>
    </SettingsCard>
  );
}

function InlineAlertPlayground() {
  const [severity, setSeverity] = React.useState<'info' | 'success' | 'warning' | 'error'>('warning');
  const [withTitle, setWithTitle] = React.useState(false);
  const [dismissible, setDismissible] = React.useState(false);
  const [visible, setVisible] = React.useState(true);
  return (
    <SettingsCard title="ข้อความแจ้งเตือนในหน้า (InlineAlert)" meta="components/common/InlineAlert">
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <TextField select size="small" label="ประเภทข้อความ" value={severity} sx={{ minWidth: 180 }}
          onChange={(event) => { setSeverity(event.target.value as typeof severity); setVisible(true); }}>
          <MenuItem value="info">ข้อมูล</MenuItem>
          <MenuItem value="success">สำเร็จ</MenuItem>
          <MenuItem value="warning">คำเตือน</MenuItem>
          <MenuItem value="error">ข้อผิดพลาด</MenuItem>
        </TextField>
        <FormControlLabel label="แสดงหัวข้อ" control={<Switch checked={withTitle} onChange={(_, checked) => setWithTitle(checked)} />} />
        <FormControlLabel label="แสดงปุ่มปิด" control={<Switch checked={dismissible} onChange={(_, checked) => setDismissible(checked)} />} />
        <Button variant="outlined" onClick={() => setVisible(true)} data-testid="dev-tools-inline-alert-show">แสดงตัวอย่าง</Button>
      </Stack>
      {visible && <InlineAlert severity={severity} title={withTitle ? 'คำแนะนำการกรอกข้อมูล' : undefined}
        onClose={dismissible ? () => setVisible(false) : undefined} data-testid="dev-tools-inline-alert-preview">
        ใช้แท็บนี้เมื่อนักศึกษา<b>ยังไม่มีบัญชีผู้ใช้</b> — ระบบจะสร้างบัญชีประเภทนักศึกษา (สถานะใช้งาน)
        พร้อมข้อมูลนักศึกษาในครั้งเดียว โดยใช้ชื่อ-นามสกุลเดียวกัน
      </InlineAlert>}
    </SettingsCard>
  );
}

function BrowserTools() {
  const [message, setMessage] = React.useState<string | null>(null);

  return (
    <SettingsCard title="เครื่องมืออื่น ๆ" meta="ข้อมูลระบบและการล้างแคชในเบราว์เซอร์">
      <Stack spacing={0.5}>
        <Typography variant="body2">Environment: <b>{appConfig.env}</b></Typography>
        <Typography variant="body2">API: <b>{appConfig.api.baseUrl}</b></Typography>
        <Typography variant="body2">Timeout: <b>{appConfig.api.timeoutMs / 1000} วินาที</b></Typography>
      </Stack>
      <Divider />
      <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          variant="outlined"
          startIcon={CleaningServicesOutlinedIcon}
          onClick={() => {
            clearCachedPermission();
            setMessage('ล้างแคชสิทธิ์แล้ว โหลดหน้าใหม่เพื่อดึงสิทธิ์ล่าสุด');
          }}
        >
          ล้างแคชสิทธิ์/เมนู
        </Button>
        <Button
          variant="outlined"
          color={ACCENT.orange}
          startIcon={CleaningServicesOutlinedIcon}
          onClick={() => {
            try {
              sessionStorage.clear();
              Object.keys(localStorage)
                .filter((k) => k.startsWith('peak') && !k.startsWith('peak.dev-tools'))
                .forEach((k) => localStorage.removeItem(k));
            } catch {
              // storage blocked
            }
            setMessage('ล้าง local/session storage ของระบบแล้ว (ยกเว้นค่า Dev Tools)');
          }}
        >
          ล้าง storage ของระบบ
        </Button>
      </Stack>
      {message && <Alert severity="info" onClose={() => setMessage(null)}>{message}</Alert>}
    </SettingsCard>
  );
}

export default function DevToolsPage() {
  const { user } = useSession();
  const roleCode = user?.userType?.code ?? user?.role;

  if (!canUseDevTools(appConfig.env, roleCode)) {
    return (
      <ErrorScreen
        code="403"
        title="ไม่มีสิทธิ์เข้าถึง"
        description="Dev Tools ใช้ได้เฉพาะ ADMIN หรือในสภาพแวดล้อมที่ไม่ใช่ production"
      />
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="dev-tools-header"
        eyebrow="ตั้งค่า"
        icon={BugReportOutlinedIcon}
        title="Dev Tools"
        description="เครื่องมือสำหรับนักพัฒนาและผู้ทดสอบ จำลองสถานะการโหลด ข้อมูลว่าง และล้าง log"
      />
      <FontScaleSettings />
      <ApiSimulation />
      <ScreenPreviews />
      <ToastPlayground />
      <InlineAlertPlayground />
      <LogCleanup />
      <BrowserTools />
    </Stack>
  );
}
