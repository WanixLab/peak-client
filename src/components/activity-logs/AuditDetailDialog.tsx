'use client';

import * as React from 'react';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseIcon from '@mui/icons-material/Close';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import LoadErrorState from '@/components/common/LoadErrorState';
import SectionHeader from '@/components/common/SectionHeader';
import { uiPx } from '@/lib/fontScale';
import type { AuditLogDetailDto, AuditLogDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { RADIUS } from '@/theme/surfaces';
import {
  ActionIcon,
  ActorAvatar,
  RESULT_META,
  ResultChip,
  SOURCE_LABELS,
  actionMeta,
  actorTypeLabel,
  formatDateTime,
  relativeTime,
  resultOf,
} from './auditLogParts';

const panelSx = { border: '1px solid', borderColor: 'divider', borderRadius: RADIUS.card, bgcolor: 'background.paper' } as const;

const linesOf = (value: string | null) => (value ? value.split('\n') : []);

/** ข้อมูลประกอบของเหตุการณ์ 1 ช่อง: ผู้ดำเนินการ เวลา ช่องทาง */
function Fact({ media, label, children, note, testId }: {
  media: React.ReactNode;
  label: string;
  children: React.ReactNode;
  note?: React.ReactNode;
  testId?: string;
}) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0, px: 1.75, py: { xs: 1, sm: 1.75 } }}>
      {media}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{label}</Typography>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid={testId}>{children}</Typography>
        {note && <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', lineHeight: 1.4 }}>{note}</Typography>}
      </Box>
    </Stack>
  );
}

function FactIcon({ icon: Icon }: { icon: SvgIconComponent }) {
  return (
    <Box sx={{ width: uiPx(36), height: uiPx(36), flexShrink: 0, borderRadius: 1.25, display: 'grid', placeItems: 'center', color: 'text.secondary', bgcolor: 'action.hover' }}>
      <Icon sx={{ fontSize: 20 }} />
    </Box>
  );
}

/** ค่า 1 ค่า: รายการหลายบรรทัดแสดงทีละบรรทัด ข้อความยาวเลื่อนดูในช่อง */
function ValueText({ value, muted }: { value: string | null; muted?: boolean }) {
  if (!value) return <Typography variant="body2" color="text.disabled">ไม่มีข้อมูล</Typography>;
  return (
    <Typography
      variant="body2"
      sx={{
        maxHeight: 200,
        overflowY: 'auto',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        lineHeight: 1.6,
        color: muted ? 'text.secondary' : 'text.primary',
        fontWeight: muted ? 400 : 500,
      }}
    >
      {value}
    </Typography>
  );
}

/** รายการที่เพิ่ม/ลบ เช่น สมาชิก สิทธิ์เมนู คำถาม (ไม่แสดงรายการที่คงเดิม บอกเฉพาะจำนวน) */
function ListDiff({ change }: { change: AuditLogDetailDto }) {
  const before = linesOf(change.old_value);
  const after = linesOf(change.new_value);
  const added = after.filter((line) => !before.includes(line));
  const removed = before.filter((line) => !after.includes(line));
  const kept = after.filter((line) => before.includes(line)).length;
  const rows = [
    ...removed.map((text) => ({ text, color: ACCENT.red, icon: RemoveRoundedIcon, label: 'ลบ' })),
    ...added.map((text) => ({ text, color: ACCENT.green, icon: AddRoundedIcon, label: 'เพิ่ม' })),
  ];
  return (
    <Stack spacing={0.5} sx={{ maxHeight: 260, overflowY: 'auto' }}>
      {rows.map(({ text, color, icon: Icon, label }, index) => (
        <Stack key={`${label}-${index}`} direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', px: 1, py: 0.5, borderRadius: 1, bgcolor: alpha(color, 0.08) }}>
          <Icon aria-label={label} sx={{ fontSize: 16, mt: '3px', color, flexShrink: 0 }} />
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere', lineHeight: 1.6 }}>{text}</Typography>
        </Stack>
      ))}
      {!rows.length && <Typography variant="body2" color="text.secondary">เปลี่ยนลำดับรายการ</Typography>}
      {kept > 0 && <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>คงเดิม {kept} รายการ</Typography>}
    </Stack>
  );
}

const isList = (change: AuditLogDetailDto) =>
  Boolean(change.old_value?.includes('\n') || change.new_value?.includes('\n'));

/**
 * ตารางข้อมูลที่บันทึกไว้
 * - compare: ชื่อช่อง / ค่าเดิม / ค่าใหม่
 * - อื่น ๆ: ชื่อช่อง / ค่า
 * จอเล็กเรียงชื่อช่องไว้บรรทัดบน
 */
function ChangeTable({ changes, compare }: { changes: AuditLogDetailDto[]; compare: boolean }) {
  const columns = compare ? 'minmax(130px, 0.8fr) 1fr 1fr' : 'minmax(130px, 0.5fr) 1fr';
  return (
    <Box sx={{ ...panelSx, overflow: 'hidden' }} data-testid="audit-log-detail-changes">
      <Box
        sx={{
          display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: columns, columnGap: 2, px: 2, py: 1,
          bgcolor: 'action.hover', typography: 'caption', fontWeight: 600, color: 'text.secondary',
        }}
      >
        <span>ข้อมูล</span>
        {compare ? <><span>ค่าเดิม</span><span>ค่าใหม่</span></> : <span>ค่า</span>}
      </Box>
      {changes.map((change, index) => (
        <Box
          key={change.id}
          data-testid="audit-log-detail-change"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: compare ? '1fr 1fr' : '1fr', sm: columns },
            columnGap: 2, rowGap: 0.5, px: 2, py: 1.25, alignItems: 'start',
            borderTop: '1px solid',
            borderColor: index ? 'divider' : { xs: 'transparent', sm: 'divider' },
          }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, lineHeight: 1.6, overflowWrap: 'anywhere' }}>
            {change.field_label ?? change.field_name}
          </Typography>
          {compare && isList(change) ? (
            <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'span 2' } }}><ListDiff change={change} /></Box>
          ) : compare ? (
            <>
              <ValueText value={change.old_value} muted />
              <ValueText value={change.new_value} />
            </>
          ) : (
            <ValueText value={change.new_value ?? change.old_value} />
          )}
        </Box>
      ))}
    </Box>
  );
}

function changesTitle(log: AuditLogDto): string {
  if (resultOf(log) !== 'SUCCESS') return 'ข้อมูลที่กรอก';
  if (log.action_type === 'CREATE') return 'ข้อมูลที่สร้าง';
  if (log.action_type === 'DELETE') return 'ข้อมูลก่อนลบ';
  if (log.action_type === 'UPDATE') return 'ข้อมูลที่เปลี่ยนแปลง';
  return 'รายละเอียดข้อมูล';
}

/** รายละเอียดบันทึกกิจกรรม 1 รายการ: สรุป ใคร เมื่อไร ช่องทางไหน และข้อมูลที่กรอกหรือเปลี่ยน */
export default function AuditDetailDialog({ open, log, loading, error, onClose }: {
  open: boolean;
  log: AuditLogDto | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  const action = log ? actionMeta(log.action_type) : null;
  const succeeded = log ? resultOf(log) === 'SUCCESS' : true;
  const accent = log && !succeeded ? RESULT_META[resultOf(log)].color : action?.color ?? ACCENT.blue;
  const changes = log?.details ?? [];
  const compare = succeeded && changes.some((change) => change.old_value) && log?.action_type !== 'DELETE';
  const summary = log?.summary ?? log?.description;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      data-testid="audit-log-detail-dialog"
      fullWidth
      maxWidth="md"
      scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}
    >
      <Box sx={{ height: 4, flexShrink: 0, bgcolor: accent }} />
      <DialogTitle sx={{ pr: 7 }}>
        {/* จอเล็ก: ชิปลงไปอยู่บรรทัดล่าง ไม่บีบชื่อเหตุการณ์ */}
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1.5, rowGap: 1 }}>
          {log && <ActionIcon action={log.action_type} size={40} />}
          <Box sx={{ minWidth: 0, flex: { xs: '1 1 calc(100% - 60px)', sm: 1 } }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }} data-testid="audit-log-detail-event">
              {log?.event_name ?? 'รายละเอียดบันทึก'}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap data-testid="audit-log-detail-module">
              {log?.module_name ?? log?.module_code}
            </Typography>
          </Box>
          {log && action && (
            <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap' }}>
              <Chip size="sm" variant="soft" color={action.color} label={action.label} testId="audit-log-detail-action" />
              <ResultChip log={log} testId="audit-log-detail-result" />
            </Stack>
          )}
        </Stack>
        <IconButton aria-label="ปิด" onClick={onClose} size="small" sx={{ position: 'absolute', top: 18, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={64} />
            <Skeleton variant="rounded" height={72} />
            <Skeleton variant="rounded" height={180} />
          </Stack>
        ) : error ? (
          <LoadErrorState message={error} title="โหลดรายละเอียดไม่สำเร็จ" />
        ) : log && (
          <Stack spacing={2.5}>
            {summary && (
              <Box sx={{ px: 2, py: 1.5, borderRadius: RADIUS.card, bgcolor: alpha(accent, 0.08) }}>
                <Typography variant="caption" sx={{ display: 'block', fontWeight: 600, color: accent }}>
                  {succeeded ? 'สรุปเหตุการณ์' : RESULT_META[resultOf(log)].hint}
                </Typography>
                <Typography variant="body1" sx={{ mt: 0.25, fontWeight: 500, lineHeight: 1.7, overflowWrap: 'anywhere' }} data-testid="audit-log-detail-description">
                  {summary}
                </Typography>
              </Box>
            )}

            <Box sx={{ ...panelSx, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1.3fr 1fr 0.8fr' } }}>
              <Fact media={<ActorAvatar log={log} />} label={`ผู้ดำเนินการ (${actorTypeLabel(log)})`} note={log.actor_user?.email} testId="audit-log-detail-actor">
                {log.actor_name ?? 'ระบบ'}
              </Fact>
              <Fact media={<FactIcon icon={AccessTimeOutlinedIcon} />} label="เวลา" note={relativeTime(log.created_at)}>
                {formatDateTime(log.created_at)}
              </Fact>
              <Fact media={<FactIcon icon={DevicesOutlinedIcon} />} label="ช่องทาง">
                {SOURCE_LABELS[log.source_type] ?? log.source_type}
              </Fact>
            </Box>

            <Stack spacing={1.25}>
              <SectionHeader level={2} title={changesTitle(log)} meta={changes.length ? `${changes.length} รายการ` : undefined} color={accent} />
              {changes.length ? (
                <ChangeTable changes={changes} compare={compare} />
              ) : (
                <Typography variant="body2" color="text.secondary">ไม่มีข้อมูลรายช่องสำหรับเหตุการณ์นี้</Typography>
              )}
            </Stack>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5, gap: 2 }}>
        {/* รหัสอ้างอิงสำหรับผู้ดูแลระบบ */}
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
          {log && (
            <>
              อ้างอิง #{log.id} · <span data-testid="audit-log-detail-event-code">{log.event_code}</span>
              {log.entity_id && <> · <span data-testid="audit-log-detail-entity-id">{log.entity_id}</span></>}
            </>
          )}
        </Typography>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} data-testid="audit-log-detail-close-button">ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}
