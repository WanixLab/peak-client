'use client';

import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import EmptyState from '@/components/common/EmptyState';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import SectionHeader from '@/components/common/SectionHeader';
import FormActionBar from '@/components/common/FormActionBar';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import { confirmLeave } from '@/utils/confirmLeave';
import {
  Alert,
  Box,
  Card,
  Stack,
  Switch,
  TextField,
  FormLabel,
  type TextFieldProps,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUserOutlined';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import PageSkeleton from '@/components/common/PageSkeleton';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import type { ConsentTopicDto, ConsentTopicInput } from '@/models';
import * as consentService from '@/services/consentService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { RichTextField } from '@/components/form-management/renderer/RichTextWidget';
import { richTextToPlainText } from '@/components/form-management/renderer/richText';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';
import { ToastMessage } from '@/components/common/AppToast';

/** Keep labels above the fields, matching permission forms. */
function ConsentField({ label, required, sx, ...props }: TextFieldProps) {
  const id = React.useId();
  return (
    <Box sx={sx}>
      <FormLabel htmlFor={id} required={required} sx={{ display: 'block', mb: 0.75, color: 'text.primary', '& .MuiFormLabel-asterisk': { color: 'error.main' } }}>
        {label}
      </FormLabel>
      <TextField {...props} id={id} required={required} fullWidth />
    </Box>
  );
}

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

export default function ConsentEditorPage({ id }: { id?: string }) {
  const router = useRouter();
  const { canManage } = usePagePermission('/settings/consent');
  const [editing, setEditing] = React.useState<ConsentTopicDto | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  // ยังไม่แตะช่องเวอร์ชัน → เสนอเลขให้เองเมื่อเนื้อหาเปลี่ยน
  const [versionTouched, setVersionTouched] = React.useState(false);
  // remount editor ทุกครั้งที่เปิด dialog ใหม่ ให้ค่าเริ่มต้นตรงกับหัวข้อที่เลือก
  const editorKey = id ?? "new";
  const [initialSortOrder, setInitialSortOrder] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  React.useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (id) {
          const row = await consentService.getById(id);
          if (!active) return;
          setEditing(row);
          setForm({ code: row.code, title: row.title, content: row.content, is_required: row.is_required, is_published: row.is_published, sort_order: row.sort_order, version: row.version });
        } else {
          const page = await consentService.listPage({ page: 1, page_size: 1, visibility: 'all' });
          if (active) { setInitialSortOrder(page.total_count + 1); setForm({ ...EMPTY_FORM, sort_order: page.total_count + 1 }); }
        }
      } catch (error) { if (active) setLoadError(messageOf(error)); }
      finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [id]);
  const baseline = editing ? { code: editing.code, title: editing.title, content: editing.content, is_required: editing.is_required, is_published: editing.is_published, sort_order: editing.sort_order, version: editing.version } : { ...EMPTY_FORM, sort_order: initialSortOrder };
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const leave = async () => { if (!saving && await confirmLeave(dirty)) router.push('/settings/consent'); };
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
      if (editing) await pageLoading.run(() => consentService.update(editing.id, input), PAGE_LOADING.save);
      else await pageLoading.run(() => consentService.create(input), PAGE_LOADING.create);

      await alert.success(
        'บันทึกแล้ว',
        bumpsVersion ? 'หัวข้อนี้ขึ้นเวอร์ชันใหม่ ผู้ใช้จะได้รับการขอให้ยืนยันอีกครั้งเมื่อเข้าสู่ระบบ' : undefined,
      );
      router.push('/settings/consent');
    } catch (error) {
      setFormError(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton variant="form" />;
  return <Stack spacing={3} component="form" noValidate onSubmit={(event) => { event.preventDefault(); if (!saving) void save(); }}>
    <PageHeader testId="consent-form-header" eyebrow="การตั้งค่าระบบ" icon={VerifiedUserIcon} gradientTo={ACCENT.violet}
      title={id ? 'แก้ไขหัวข้อความยินยอม' : 'เพิ่มหัวข้อความยินยอม'}
      description="กำหนดหัวข้อ เนื้อหา และเงื่อนไขการขอความยินยอมก่อนเข้าใช้งานระบบ"
      actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" onClick={() => void leave()} disabled={saving} /></HeaderActionGroup>} />
    {loadError ? <LoadErrorState panel message={loadError} testId="consent-form-load-error" /> : !canManage ? <EmptyState panel icon={LockOutlinedIcon} title="คุณไม่มีสิทธิ์จัดการหัวข้อความยินยอม" /> : <>
    {formError && <ToastMessage message={formError} position="top-center" testId="consent-form-error" />}
    {bumpsVersion && <Alert severity="warning" data-testid="consent-version-warning">การแก้ไขนี้จะขึ้นเป็นเวอร์ชัน {version} ผู้ใช้จะได้รับการขอให้ยืนยันหัวข้อนี้อีกครั้ง</Alert>}
    <Box component="fieldset" disabled={saving} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}><Stack spacing={3}>
      <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}><Stack spacing={2.5}>
        <SectionHeader icon={VerifiedUserIcon} title="ข้อมูลหัวข้อ" description="รหัสอ้างอิง ชื่อหัวข้อ ลำดับการแสดง และเวอร์ชัน" />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <ConsentField
                label="รหัส"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                helperText="ภาษาอังกฤษตัวพิมพ์ใหญ่ ตัวเลข และ _ เช่น PRIVACY_POLICY"
                slotProps={{ htmlInput: { maxLength: 100, 'data-testid': 'consent-form-code' } }}
                sx={{ flex: 1 }}
              />
              <ConsentField
                label="ลำดับการแสดง"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Math.max(0, Number(e.target.value) || 0) })}
                slotProps={{ htmlInput: { min: 0, 'data-testid': 'consent-form-sort-order' } }}
                sx={{ width: { sm: 140 } }}
              />
              <ConsentField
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
            <ConsentField
              label="ชื่อหัวข้อ"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'consent-form-title' } }}
            />
          </Stack></Card>
          <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}><Stack spacing={2.5}>
            <SectionHeader icon={VerifiedUserIcon} title="เนื้อหาความยินยอม" description="ข้อความที่ผู้ใช้จะอ่านก่อนตัดสินใจให้ความยินยอม" />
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
          </Stack></Card>
          <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}><Stack spacing={2.5}>
            <SectionHeader icon={VerifiedUserIcon} title="การเผยแพร่และการตอบรับ" description="กำหนดสถานะการแสดงหัวข้อและเงื่อนไขการเข้าใช้งาน" />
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

      </Stack></Card>
    </Stack></Box>
    <FormActionBar>
      <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={saving} onClick={() => void leave()} data-testid="consent-form-cancel-button">ยกเลิก</Button>
      <Button type="submit" variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={saving} data-testid="consent-form-save-button">บันทึก</Button>
    </FormActionBar>
    </>}
  </Stack>;
}
