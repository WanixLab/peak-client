'use client';

import { usePagePermission } from '@/components/layout/PagePermission';
import { useSession } from '@/hooks/useSession';
import * as React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PublishOutlinedIcon from '@mui/icons-material/PublishOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PageHeader from '@/components/common/PageHeader';
import { alert } from '@/components/alert/AlertProvider';
import {
  mockSystemUpdates,
  systemUpdateCategoryLabels,
  systemUpdateStatusLabels,
  type SystemUpdateCategory,
  type SystemUpdateItem,
  type SystemUpdateStatus,
} from '@/data/systemUpdates';
import { ACCENT } from '@/theme/accents';
import { softCard, softCardHover } from '@/theme/surfaces';
import { STATUS_COLORS } from '@/config';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import FilterBar from '@/components/common/FilterBar';
import { uiPx } from '@/lib/fontScale';

const categoryMeta: Record<
  SystemUpdateCategory,
  { color: string; icon: typeof AutoAwesomeOutlinedIcon }
> = {
  feature: { color: ACCENT.violet, icon: AutoAwesomeOutlinedIcon },
  improvement: { color: ACCENT.blue, icon: BuildOutlinedIcon },
  maintenance: { color: ACCENT.amber, icon: ScheduleOutlinedIcon },
  security: { color: ACCENT.green, icon: SecurityOutlinedIcon },
};

const statusColor: Record<SystemUpdateStatus, string> = {
  published: STATUS_COLORS.status.PUBLISHED,
  scheduled: STATUS_COLORS.status.SCHEDULED,
  draft: STATUS_COLORS.status.DRAFT,
};

function sectionId(id: string) {
  return `system-${id}`;
}

export default function SystemUpdatesCenter() {
  const session = useSession();
  const { canManage } = usePagePermission();
  const [updates, setUpdates] = React.useState<SystemUpdateItem[]>(mockSystemUpdates);
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<'all' | SystemUpdateCategory>('all');
  const [status, setStatus] = React.useState<'all' | SystemUpdateStatus>(
    canManage ? 'all' : 'published',
  );
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SystemUpdateItem | null>(null);

  React.useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const normalizedSearch = search.trim().toLocaleLowerCase('th');
  const visibleUpdates = updates.filter((update) => {
    if (!canManage && update.status !== 'published') return false;
    if (category !== 'all' && update.category !== category) return false;
    if (status !== 'all' && update.status !== status) return false;
    return [update.title, update.summary, update.version, update.audience, ...update.details]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase('th')
      .includes(normalizedSearch);
  });

  const publishedCount = updates.filter((update) => update.status === 'published').length;
  const scheduledCount = updates.filter((update) => update.status === 'scheduled').length;
  const draftCount = updates.filter((update) => update.status === 'draft').length;
  const unreadCount = updates.filter((update) => update.status === 'published' && !update.read).length;
  const pinnedCount = updates.filter(
    (update) => update.status === 'published' && update.pinned,
  ).length;

  const openCreate = () => {
    if (!canManage) return;
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (update: SystemUpdateItem) => {
    if (!canManage) return;
    setEditing(update);
    setEditorOpen(true);
  };

  const handleEditorSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const nextStatus = String(values.get('status')) as SystemUpdateStatus;
    const nextCategory = String(values.get('category')) as SystemUpdateCategory;
    const detailText = String(values.get('details') || '');
    const now = '16 ส.ค. 2569 เมื่อสักครู่';
    const nextItem: SystemUpdateItem = {
      id: editing?.id ?? `update-mock-${updates.length + 1}`,
      title: String(values.get('title') || ''),
      summary: String(values.get('summary') || ''),
      details: detailText.split('\n').map((line) => line.trim()).filter(Boolean),
      version: String(values.get('version') || '') || undefined,
      category: nextCategory,
      status: nextStatus,
      audience: String(values.get('audience') || 'ผู้ใช้งานทุกคน'),
      publishedAt: nextStatus === 'published' ? editing?.publishedAt ?? now : undefined,
      scheduledAt:
        nextStatus === 'scheduled' ? String(values.get('scheduledAt') || now) : undefined,
      author: session.name ?? 'System Administrator',
      pinned: editing?.pinned ?? false,
      read: true,
    };

    setUpdates((current) =>
      editing
        ? current.map((item) => (item.id === editing.id ? nextItem : item))
        : [nextItem, ...current],
    );
    setEditorOpen(false);
    await alert.success(
      editing ? 'บันทึกการแก้ไขแล้ว' : 'สร้างประกาศอัปเดตแล้ว',
      'ข้อมูลตัวอย่างนี้ยังไม่ได้บันทึกลงฐานข้อมูล',
    );
  };

  const publishUpdate = async (update: SystemUpdateItem) => {
    if (!canManage) return;
    setUpdates((current) =>
      current.map((item) =>
        item.id === update.id
          ? { ...item, status: 'published', publishedAt: '16 ส.ค. 2569 เมื่อสักครู่' }
          : item,
      ),
    );
    await alert.success('เผยแพร่ประกาศแล้ว', 'ผู้ใช้งานจะเห็นประกาศนี้ใน Header (mock data)');
  };

  const deleteUpdate = async (update: SystemUpdateItem) => {
    if (!canManage) return;
    const confirmed = await alert.confirm(
      'ลบประกาศอัปเดต',
      `ต้องการลบ “${update.title}” ใช่หรือไม่?`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;
    setUpdates((current) => current.filter((item) => item.id !== update.id));
    await alert.success('ลบประกาศแล้ว', 'ข้อมูลตัวอย่างถูกนำออกจากรายการเรียบร้อย');
  };

  return (
    <Stack spacing={{ xs: 3, md: 4 }} sx={{ width: '100%', pb: 4 }}>
      <Box id="manage" sx={{ scrollMarginTop: 92 }}>
        <PageHeader
          testId="system-updates-header"
          title="อัปเดตระบบ"
          description="ติดตามฟีเจอร์ใหม่ การปรับปรุง ความปลอดภัย และกำหนดการบำรุงรักษา"
          actions={
            canManage ? (
              <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreate} data-testid="system-updates-add-button">
                สร้างประกาศ
              </Button>
            ) : undefined
          }
        />
      </Box>

      <Card
        sx={(theme) => ({
          ...softCard(theme),
          position: 'relative',
          overflow: 'hidden',
          color: '#fff',
          background: theme.palette.primary.dark,
        })}
      >
        <Box sx={{ p: { xs: 3, md: 4 }, position: 'relative' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.35fr) minmax(280px, .65fr)' },
              gap: 3,
              alignItems: 'center',
            }}
          >
            <Stack spacing={1.5}>
              <Chip
                icon={<CampaignOutlinedIcon />}
                label="มีอะไรใหม่ใน PEAK"
                sx={{ alignSelf: 'flex-start', color: '#fff', bgcolor: 'rgba(255,255,255,.15)', '& .MuiChip-icon': { color: '#fff' } }}
              />
              <Typography variant="h3" sx={{ fontWeight: 700 }} data-testid="system-updates-latest-version">
                เวอร์ชันล่าสุด v1.8.0
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,.8)', maxWidth: 720 }}>
                รวมประกาศสำคัญและรายละเอียดการเปลี่ยนแปลง เพื่อให้ทุกคนเตรียมตัวและใช้งานฟีเจอร์ใหม่ได้อย่างมั่นใจ
              </Typography>
            </Stack>
            <Card sx={{ bgcolor: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.18)' }}>
              <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: uiPx(42), height: uiPx(42), borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'rgba(34,197,94,.2)', color: '#86efac' }}>
                    <CheckCircleOutlinedIcon />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }} data-testid="system-updates-system-status">ระบบทำงานเป็นปกติ</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,.72)' }}>
                      อัปเดตสถานะล่าสุดวันนี้ 10:30 น.
                    </Typography>
                  </Box>
                </Stack>
                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,.16)' }} />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,.72)' }}>
                  กำหนดการถัดไป
                </Typography>
                <Typography sx={{ mt: 0.5, fontWeight: 600 }} data-testid="system-updates-next-maintenance">
                  ปิดปรับปรุง 18 ส.ค. 22:00–23:30 น.
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Card>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: `repeat(${canManage ? 4 : 3}, minmax(0, 1fr))`,
          },
          gap: 2,
        }}
      >
        {[
          { id: 'published', label: 'เผยแพร่แล้ว', value: publishedCount, color: ACCENT.green, icon: VisibilityOutlinedIcon },
          { id: 'unread', label: 'ยังไม่ได้อ่าน', value: unreadCount, color: ACCENT.violet, icon: CampaignOutlinedIcon },
          ...(canManage
            ? [
                { id: 'scheduled', label: 'ตั้งเวลาเผยแพร่', value: scheduledCount, color: ACCENT.blue, icon: ScheduleOutlinedIcon },
                { id: 'draft', label: 'ฉบับร่าง', value: draftCount, color: ACCENT.gray, icon: EditOutlinedIcon },
              ]
            : [
                { id: 'pinned', label: 'ประกาศสำคัญ', value: pinnedCount, color: ACCENT.amber, icon: ScheduleOutlinedIcon },
              ]),
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} sx={softCard} data-testid={`system-updates-${item.id}-kpi`}>
              <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: uiPx(42), height: uiPx(42), borderRadius: 2.25, display: 'grid', placeItems: 'center', color: item.color, bgcolor: alpha(item.color, .1) }}>
                    <Icon />
                  </Box>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 700 }} data-testid={`system-updates-${item.id}-kpi-value`}>{item.value}</Typography>
                    <Typography variant="body2" color="text.secondary" data-testid={`system-updates-${item.id}-kpi-label`}>{item.label}</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          );
        })}
      </Box>

      <FilterBar
        testId="system-updates-filter"
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อประกาศ เวอร์ชัน หรือรายละเอียด' }}
        filters={[
          {
            key: 'category',
            label: 'ประเภท',
            value: category,
            onChange: (value) => setCategory(value as typeof category),
            options: [{ value: 'all', label: 'ทุกประเภท' }, ...Object.entries(systemUpdateCategoryLabels).map(([value, label]) => ({ value, label }))],
          },
          ...(canManage ? [{
            key: 'status',
            label: 'สถานะ',
            value: status,
            onChange: (value: string) => setStatus(value as typeof status),
            options: [{ value: 'all', label: 'ทุกสถานะ' }, ...Object.entries(systemUpdateStatusLabels).map(([value, label]) => ({ value, label }))],
          }] : []),
        ]}
        active={Boolean(search.trim()) || category !== 'all' || status !== (canManage ? 'all' : 'published')}
        onReset={() => { setSearch(''); setCategory('all'); setStatus(canManage ? 'all' : 'published'); }}
      />

      <Stack spacing={2}>
        {visibleUpdates.length === 0 && (
          <EmptyState testId="system-updates-empty" icon={SearchOffRoundedIcon} title="ไม่พบประกาศที่ตรงกับตัวกรอง" description="ลองเปลี่ยนคำค้นหาหรือประเภทประกาศ" />
        )}

        {visibleUpdates.map((update) => {
          const meta = categoryMeta[update.category];
          const Icon = meta.icon;
          return (
            <Card
              key={update.id}
              id={sectionId(update.id)}
              data-testid="system-updates-card"
              sx={[softCardHover, { scrollMarginTop: 92, overflow: 'visible' }]}
            >
              <CardContent sx={{ p: { xs: 2.5, md: 3 }, '&:last-child': { pb: { xs: 2.5, md: 3 } } }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} sx={{ alignItems: { md: 'flex-start' } }}>
                  <Box sx={{ width: uiPx(52), height: uiPx(52), borderRadius: 2.25, display: 'grid', placeItems: 'center', color: meta.color, bgcolor: alpha(meta.color, .1), flexShrink: 0 }}>
                    <Icon />
                  </Box>
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                      <Chip size="small" label={systemUpdateCategoryLabels[update.category]} sx={{ color: meta.color, bgcolor: alpha(meta.color, .1), fontWeight: 600 }} data-testid="system-updates-card-category" />
                      {update.version && <Chip size="small" label={update.version} variant="outlined" data-testid="system-updates-card-version" />}
                      {canManage && <Chip size="small" label={systemUpdateStatusLabels[update.status]} sx={{ color: statusColor[update.status], bgcolor: alpha(statusColor[update.status], .1) }} data-testid="system-updates-card-status" />}
                      {update.pinned && <Chip size="small" label="ปักหมุด" color="primary" data-testid="system-updates-card-pinned" />}
                      {!update.read && update.status === 'published' && <Box aria-label="ยังไม่ได้อ่าน" data-testid="system-updates-card-unread" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />}
                    </Stack>
                    <Typography variant="h5" sx={{ fontWeight: 700, mt: 1.25 }} data-testid="system-updates-card-title">{update.title}</Typography>
                    <Typography color="text.secondary" sx={{ mt: .75 }} data-testid="system-updates-card-summary">{update.summary}</Typography>
                    <Box component="ul" sx={{ pl: 2.5, my: 2 }}>
                      {update.details.map((detail) => <Typography component="li" variant="body2" color="text.secondary" key={detail} sx={{ mb: .5 }} data-testid="system-updates-card-detail">{detail}</Typography>)}
                    </Box>
                    <Stack direction="row" sx={{ gap: 1.5, flexWrap: 'wrap', color: 'text.secondary' }}>
                      <Typography variant="caption" data-testid="system-updates-card-audience">กลุ่มเป้าหมาย: {update.audience}</Typography>
                      <Typography variant="caption" data-testid="system-updates-card-date">{update.publishedAt ?? update.scheduledAt ?? 'ยังไม่กำหนดวันเผยแพร่'}</Typography>
                      <Typography variant="caption" data-testid="system-updates-card-author">โดย {update.author}</Typography>
                    </Stack>
                  </Box>
                  {canManage && (
                    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                      <Button variant="outlined" size="small" startIcon={<EditOutlinedIcon />} onClick={() => openEdit(update)} data-testid="system-updates-card-edit-button">แก้ไข</Button>
                      {update.status !== 'published' && <Button variant="contained" size="small" startIcon={<PublishOutlinedIcon />} onClick={() => void publishUpdate(update)} data-testid="system-updates-card-publish-button">เผยแพร่</Button>}
                      <Button color="error" variant="outlined" size="small" startIcon={<DeleteOutlinedIcon />} onClick={() => void deleteUpdate(update)} data-testid="system-updates-card-delete-button">ลบ</Button>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      <Dialog open={editorOpen} onClose={() => setEditorOpen(false)} fullWidth maxWidth="md" data-testid="system-update-form-dialog">
        <Box component="form" onSubmit={handleEditorSubmit}>
          <DialogTitle data-testid="system-update-form-title">{editing ? 'แก้ไขประกาศอัปเดต' : 'สร้างประกาศอัปเดต'}</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2, pt: 1 }}>
              <TextField required name="title" label="หัวข้อประกาศ" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-title-input' } }} defaultValue={editing?.title ?? ''} sx={{ gridColumn: { sm: '1 / -1' } }} />
              <TextField name="version" label="เวอร์ชัน (ถ้ามี)" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-version-input' } }} defaultValue={editing?.version ?? ''} />
              <TextField select required name="category" label="ประเภท" slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'system-update-form-category-select' } as React.HTMLAttributes<HTMLDivElement> } }} defaultValue={editing?.category ?? 'feature'}>
                {Object.entries(systemUpdateCategoryLabels).map(([value, label]) => <MenuItem key={value} value={value} data-testid="select-option">{label}</MenuItem>)}
              </TextField>
              <TextField select required name="status" label="สถานะ" slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'system-update-form-status-select' } as React.HTMLAttributes<HTMLDivElement> } }} defaultValue={editing?.status ?? 'draft'}>
                {Object.entries(systemUpdateStatusLabels).map(([value, label]) => <MenuItem key={value} value={value} data-testid="select-option">{label}</MenuItem>)}
              </TextField>
              <TextField required name="audience" label="กลุ่มเป้าหมาย" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-audience-input' } }} defaultValue={editing?.audience ?? 'ผู้ใช้งานทุกคน'} />
              <TextField name="scheduledAt" label="กำหนดเผยแพร่" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-scheduled-at-input' } }} defaultValue={editing?.scheduledAt ?? ''} sx={{ gridColumn: { sm: '1 / -1' } }} />
              <TextField required multiline minRows={3} name="summary" label="ข้อความสรุป" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-summary-input' } }} defaultValue={editing?.summary ?? ''} sx={{ gridColumn: { sm: '1 / -1' } }} />
              <TextField required multiline minRows={5} name="details" label="รายละเอียด (หนึ่งรายการต่อหนึ่งบรรทัด)" slotProps={{ htmlInput: { 'data-testid': 'system-update-form-details-input' } }} defaultValue={editing?.details.join('\n') ?? ''} sx={{ gridColumn: { sm: '1 / -1' } }} />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setEditorOpen(false)} data-testid="system-update-form-cancel-button">ยกเลิก</Button>
            <Button type="submit" variant="contained" data-testid="system-update-form-save-button" sx={{ bgcolor: ACCENT.green, '&:hover': { bgcolor: ACCENT.green, filter: 'brightness(0.95)' } }}>{editing ? 'บันทึกการแก้ไข' : 'สร้างประกาศ'}</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
