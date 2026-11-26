'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { GridColDef } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/AddRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUserOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined';
import PublicIcon from '@mui/icons-material/PublicOutlined';
import LockIcon from '@mui/icons-material/LockOutlined';
import TuneIcon from '@mui/icons-material/TuneOutlined';
import ConsentResponsesPanel from '@/components/consent/ConsentResponsesPanel';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import DataTable from '@/components/common/DataTable';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useDebounced, useServerTable } from '@/components/common/useServerTable';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { CATEGORY_COLORS, STATUS_COLORS } from '@/config';
import type { ConsentTopicDto, ConsentTopicInput, ConsentTopicVisibility } from '@/models';
import * as consentService from '@/services/consentService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { RichTextField } from '@/components/form-management/renderer/RichTextWidget';
import { richTextToPlainText } from '@/components/form-management/renderer/richText';

const EMPTY_FORM: Required<ConsentTopicInput> = {
  code: '',
  title: '',
  content: '',
  is_required: false,
  is_published: true,
  sort_order: 1,
  version: 1,
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'เกิดข้อผิดพลาด';
}

/** A switch with its title and explanation, in a bordered card that toggles on click. */
function OptionCard({
  checked,
  onChange,
  title,
  description,
  testId,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
  testId: string;
}) {
  return (
    <Box
      component="label"
      sx={(theme) => ({
        flex: 1,
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-start',
        p: 2,
        borderRadius: 3,
        cursor: 'pointer',
        border: '1px solid',
        borderColor: checked ? alpha(theme.palette.primary.main, 0.5) : theme.palette.divider,
        bgcolor: checked ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
        transition: 'border-color 180ms ease, background-color 180ms ease',
        '&:hover': { borderColor: alpha(theme.palette.primary.main, 0.5) },
      })}
    >
      <Box sx={{ flex: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, lineHeight: 1.6 }}>
          {description}
        </Typography>
      </Box>
      <Switch
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        sx={{ mt: -0.5, mr: -1 }}
        slotProps={{ input: { 'data-testid': testId } as React.InputHTMLAttributes<HTMLInputElement> }}
      />
    </Box>
  );
}

export default function ConsentSettingsPage() {
  const { canManage } = usePagePermission();
  const [search, setSearch] = React.useState('');
  const [visibility, setVisibility] = React.useState<ConsentTopicVisibility>('all');
  const keyword = useDebounced(search.trim());
  const table = useServerTable(
    (query) => consentService.listPage({ ...query, keyword: keyword || undefined, visibility }),
    { keyword, visibility },
    { defaultSort: [{ field: 'sort_order', sort: 'asc' }] },
  );

  const [editing, setEditing] = React.useState<ConsentTopicDto | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  // ยังไม่แตะช่องเวอร์ชัน → เสนอเลขให้เองเมื่อเนื้อหาเปลี่ยน
  const [versionTouched, setVersionTouched] = React.useState(false);
  // remount editor ทุกครั้งที่เปิด dialog ใหม่ ให้ค่าเริ่มต้นตรงกับหัวข้อที่เลือก
  const [editorKey, setEditorKey] = React.useState(0);
  const [tab, setTab] = React.useState<'topics' | 'responses'>('topics');
  const [responsesTopic, setResponsesTopic] = React.useState('all');

  const openResponses = (row: ConsentTopicDto) => {
    setResponsesTopic(row.id);
    setTab('responses');
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sort_order: table.total + 1 });
    setVersionTouched(false);
    setEditorKey((key) => key + 1);
    setFormError('');
    setDialogOpen(true);
  };
  const openEdit = (row: ConsentTopicDto) => {
    setEditing(row);
    setForm({
      code: row.code,
      title: row.title,
      content: row.content,
      is_required: row.is_required,
      is_published: row.is_published,
      sort_order: row.sort_order,
      version: row.version,
    });
    setVersionTouched(false);
    setEditorKey((key) => key + 1);
    setFormError('');
    setDialogOpen(true);
  };

  // แก้ชื่อหัวข้อ เนื้อหา หรือความจำเป็น → เสนอเวอร์ชันถัดไปให้ (แก้เลขเองได้ เช่น แก้คำผิดใช้เลขเดิม)
  const contentChanged = Boolean(
    editing &&
      (form.title.trim() !== editing.title ||
        form.content !== editing.content ||
        form.is_required !== editing.is_required),
  );
  const version = editing && !versionTouched ? editing.version + (contentChanged ? 1 : 0) : form.version;
  const bumpsVersion = Boolean(editing && version !== editing.version);

  const save = async () => {
    if (!canManage) return;
    const input: ConsentTopicInput = {
      ...form,
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      version,
    };
    if (!input.code || !input.title || !richTextToPlainText(input.content).trim()) {
      setFormError('กรุณากรอกรหัส ชื่อหัวข้อ และเนื้อหาให้ครบ');
      return;
    }
    if (!/^[A-Z0-9_]+$/.test(input.code)) {
      setFormError('รหัสใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _');
      return;
    }
    if (!Number.isInteger(version) || version < 1 || (editing && version < editing.version)) {
      setFormError(editing ? `เวอร์ชันต้องไม่ต่ำกว่าเวอร์ชันปัจจุบัน (v${editing.version})` : 'เวอร์ชันต้องเป็นตัวเลขตั้งแต่ 1 ขึ้นไป');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing) await consentService.update(editing.id, input);
      else await consentService.create(input);
      setDialogOpen(false);
      table.reload();
      await alert.success(
        'บันทึกแล้ว',
        bumpsVersion ? 'หัวข้อนี้ขึ้นเวอร์ชันใหม่ ผู้ใช้จะได้รับการขอให้ยืนยันอีกครั้งเมื่อเข้าสู่ระบบ' : undefined,
      );
    } catch (error) {
      setFormError(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: ConsentTopicDto) => {
    if (!canManage) return;
    const confirmed = await alert.confirm(
      'ลบหัวข้อความยินยอม?',
      `ลบหัวข้อ "${row.title}" ใช่หรือไม่? ผู้ใช้จะไม่ถูกถามหัวข้อนี้อีก ส่วนคำตอบเดิมยังเก็บไว้เป็นหลักฐาน`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;
    try {
      await consentService.remove(row.id);
      table.reload();
      await alert.success('ลบแล้ว', `ลบหัวข้อ "${row.title}" เรียบร้อยแล้ว`);
    } catch (error) {
      await alert.error('ลบไม่สำเร็จ', messageOf(error));
    }
  };

  const columns: GridColDef<ConsentTopicDto>[] = [
    { field: 'sort_order', headerName: 'ลำดับ', width: 90, align: 'center', headerAlign: 'center' },
    {
      field: 'title',
      headerName: 'หัวข้อ',
      flex: 1,
      minWidth: 260,
      renderCell: ({ row }) => (
        <Stack sx={{ minWidth: 0, justifyContent: 'center', height: '100%' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap data-testid="consent-row-title">
            {row.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap data-testid="consent-row-code">
            {row.code}{'  '}
            <Box component="span" sx={{ color: 'text.disabled' }}>{richTextToPlainText(row.content).replace(/\s+/g, ' ')}</Box>
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'version',
      headerName: 'เวอร์ชัน',
      width: 100,
      align: 'center',
      headerAlign: 'center',
      renderCell: ({ row }) => <Typography variant="body2">{row.version}</Typography>,
    },
    {
      field: 'is_required',
      headerName: 'การตอบ',
      width: 130,
      sortable: false,
      renderCell: ({ row }) => (
        <Chip
          size="sm"
          variant="soft"
          icon={row.is_required ? LockIcon : TuneIcon}
          color={row.is_required ? CATEGORY_COLORS.consentRequirement.REQUIRED : CATEGORY_COLORS.consentRequirement.OPTIONAL}
          label={row.is_required ? 'จำเป็น' : 'เลือกได้'}
        />
      ),
    },
    {
      field: 'is_published',
      headerName: 'สถานะ',
      width: 130,
      sortable: false,
      renderCell: ({ row }) => (
        <Chip
          size="sm"
          variant="soft"
          icon={row.is_published ? PublicIcon : VisibilityOffIcon}
          color={row.is_published ? STATUS_COLORS.consent.PUBLISHED : STATUS_COLORS.consent.HIDDEN}
          label={row.is_published ? 'เผยแพร่' : 'ซ่อน'}
        />
      ),
    },
    {
      field: 'answers',
      headerName: 'คำตอบเวอร์ชันปัจจุบัน',
      width: 200,
      sortable: false,
      renderCell: ({ row }) => {
        const total = row.accepted_count + row.declined_count;
        const percent = total ? Math.round((row.accepted_count / total) * 100) : 0;
        return (
          <Stack spacing={0.75} sx={{ justifyContent: 'center', height: '100%', width: '100%' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                ยินยอม {row.accepted_count}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                ไม่ยินยอม {row.declined_count}
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={percent}
              aria-label={`ยินยอม ${percent}%`}
              sx={(theme) => ({
                height: 6,
                borderRadius: 3,
                bgcolor: total ? alpha(STATUS_COLORS.consent.DECLINED, 0.25) : theme.palette.action.hover,
                '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: STATUS_COLORS.consent.ACCEPTED },
              })}
            />
          </Stack>
        );
      },
    },
  ];
  columns.push({
    field: 'actions',
    headerName: 'จัดการ',
    width: canManage ? 140 : 80,
    align: 'center',
    headerAlign: 'center',
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    renderCell: ({ row }) => (
      <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
        <Tooltip title="ดูคำตอบของผู้ใช้">
          <IconButton
            size="small"
            aria-label={`ดูคำตอบหัวข้อ ${row.title}`}
            data-testid="consent-row-responses-button"
            onClick={() => openResponses(row)}
            sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.08) } }}
          >
            <VisibilityIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        {canManage && (
          <>
          <Tooltip title="แก้ไข">
            <IconButton
              size="small"
              aria-label={`แก้ไขหัวข้อ ${row.title}`}
              data-testid="consent-row-edit-button"
              onClick={() => openEdit(row)}
              sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="ลบ">
            <IconButton
              size="small"
              aria-label={`ลบหัวข้อ ${row.title}`}
              data-testid="consent-row-delete-button"
              onClick={() => void remove(row)}
              sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          </>
        )}
      </Stack>
    ),
  });

  if (table.initialLoading) return <PageSkeleton variant="list" />;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        testId="consent-header"
        eyebrow="การตั้งค่าระบบ"
        icon={VerifiedUserIcon}
        gradientTo={ACCENT.violet}
        title="ความยินยอม (PDPA)"
        description="จัดการหัวข้อความยินยอมที่ผู้ใช้ต้องตอบก่อนเข้าใช้งานระบบ และดูว่าใครให้ความยินยอมอะไรไปบ้าง"
        actions={
          canManage && tab === 'topics' ? (
            <Button variant="solid" color="#ffffff" startIcon={AddIcon} data-testid="consent-add-button" onClick={openCreate}>
              เพิ่มหัวข้อ
            </Button>
          ) : undefined
        }
      />
      <Tabs
        value={tab}
        onChange={(_, value: 'topics' | 'responses') => setTab(value)}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="topics" label="หัวข้อความยินยอม" data-testid="consent-tab-topics" />
        <Tab value="responses" label="คำตอบของผู้ใช้" data-testid="consent-tab-responses" />
      </Tabs>
      {tab === 'responses' ? (
        <ConsentResponsesPanel
          topicFilter={responsesTopic}
          onTopicFilterChange={setResponsesTopic}
        />
      ) : (
      <>
      {table.error && (
        <Alert
          severity="error"
          action={
            <Button variant="ghost" size="sm" data-testid="consent-retry-button" onClick={table.reload}>
              ลองใหม่
            </Button>
          }
        >
          {table.error}
        </Alert>
      )}
      <FilterBar
        testId="consent"
        align="right"
        leading={
          <Box>
            <Typography variant="subtitle2" data-testid="consent-total">
              หัวข้อความยินยอม {table.total} รายการ
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              เมื่อแก้ชื่อหัวข้อ เนื้อหา หรือความจำเป็น ผู้ใช้ทุกคนจะได้รับการขอให้ยืนยันอีกครั้ง
            </Typography>
          </Box>
        }
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหารหัสหรือชื่อหัวข้อ…', minWidth: 260 }}
        filters={[
          {
            key: 'visibility',
            label: 'สถานะ',
            value: visibility,
            onChange: (value: string) => setVisibility(value as ConsentTopicVisibility),
            minWidth: 160,
            options: [
              { value: 'all', label: 'ทุกสถานะ' },
              { value: 'published', label: 'เผยแพร่' },
              { value: 'hidden', label: 'ซ่อน' },
            ],
          },
        ]}
        active={search !== '' || visibility !== 'all'}
        onReset={() => {
          setSearch('');
          setVisibility('all');
        }}
      />
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<ConsentTopicDto>
          testId="consent-table"
          columns={columns}
          getRowId={(row) => row.id}
          rowHeight={64}
          columnHeaderHeight={52}
          noRowsLabel="ยังไม่มีหัวข้อความยินยอม"
          {...table.gridProps}
        />
      </Card>
      </>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => !saving && setDialogOpen(false)}
        fullWidth
        maxWidth="md"
        data-testid="consent-form-dialog"
      >
        <DialogTitle component="div" sx={{ pb: 1.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: ACCENT.teal, bgcolor: alpha(ACCENT.teal, 0.12) }}>
              <VerifiedUserIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                {editing ? 'แก้ไขหัวข้อความยินยอม' : 'เพิ่มหัวข้อความยินยอม'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {editing ? `เวอร์ชันปัจจุบัน v${editing.version}` : 'ผู้ใช้จะเห็นหัวข้อนี้ในหน้ายืนยันก่อนเริ่มใช้งาน'}
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {formError && <Alert severity="error">{formError}</Alert>}
            {bumpsVersion && (
              <Alert severity="warning" data-testid="consent-version-warning">
                การแก้ไขนี้จะขึ้นเป็นเวอร์ชัน {(editing?.version ?? 0) + 1} ผู้ใช้ทุกคนจะได้รับการขอให้ยืนยันหัวข้อนี้อีกครั้ง
              </Alert>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="รหัส"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                helperText="ภาษาอังกฤษตัวพิมพ์ใหญ่ ตัวเลข และ _ เช่น PRIVACY_POLICY"
                slotProps={{ htmlInput: { maxLength: 100, 'data-testid': 'consent-form-code' } }}
                sx={{ flex: 1 }}
              />
              <TextField
                label="ลำดับการแสดง"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Math.max(0, Number(e.target.value) || 0) })}
                slotProps={{ htmlInput: { min: 0, 'data-testid': 'consent-form-sort-order' } }}
                sx={{ width: { sm: 140 } }}
              />
              <TextField
                label="เวอร์ชัน"
                type="number"
                required
                value={version}
                onChange={(e) => {
                  setVersionTouched(true);
                  setForm({ ...form, version: Math.trunc(Number(e.target.value)) || 0 });
                }}
                helperText={editing ? `ปัจจุบัน v${editing.version}` : ' '}
                slotProps={{ htmlInput: { min: editing?.version ?? 1, max: 9999, 'data-testid': 'consent-form-version' } }}
                sx={{ width: { sm: 140 } }}
              />
            </Stack>
            <TextField
              label="ชื่อหัวข้อ"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'consent-form-title' } }}
            />
            <Stack spacing={0.75} data-testid="consent-form-content">
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                เนื้อหา <Box component="span" sx={{ color: 'error.main' }}>*</Box>
              </Typography>
              <RichTextField
                key={editorKey}
                value={form.content}
                onChange={(html) => setForm((current) => ({ ...current, content: html ?? '' }))}
                label="เนื้อหา"
                placeholder="พิมพ์เนื้อหาที่ผู้ใช้จะอ่านก่อนตอบ"
                minHeight={220}
              />
              <Typography variant="caption" color="text.secondary">
                เช่น ข้อมูลที่เก็บ วัตถุประสงค์ ระยะเวลาเก็บ และสิทธิ์ของเจ้าของข้อมูล
              </Typography>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <OptionCard
                checked={form.is_required}
                onChange={(checked) => setForm({ ...form, is_required: checked })}
                title="จำเป็นต่อการใช้งาน"
                description="ผู้ใช้ต้องยอมรับหัวข้อนี้จึงจะเริ่มใช้งานระบบได้ ถ้าปิดไว้ ผู้ใช้เลือกยินยอมหรือไม่ก็ได้"
                testId="consent-form-required"
              />
              <OptionCard
                checked={form.is_published}
                onChange={(checked) => setForm({ ...form, is_published: checked })}
                title="เผยแพร่"
                description="แสดงหัวข้อนี้ให้ผู้ใช้ตอบเมื่อเข้าสู่ระบบ ถ้าปิดไว้ จะยังไม่ถามผู้ใช้"
                testId="consent-form-published"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={saving} data-testid="consent-form-cancel-button" onClick={() => setDialogOpen(false)}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={saving} data-testid="consent-form-save-button" onClick={() => void save()}>
            บันทึก
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
