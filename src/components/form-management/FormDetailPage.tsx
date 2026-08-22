'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Divider,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DraftsOutlinedIcon from '@mui/icons-material/DraftsOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FolderCopyOutlinedIcon from '@mui/icons-material/FolderCopyOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import KpiCard from '@/components/common/KpiCard';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import { versionToDraft } from '@/components/form-management/builder/formDraftAdapter';
import FormRenderer from '@/components/form-management/renderer/FormRenderer';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  clearSelectedForm,
  fetchFormDetails,
  fetchFormVersionDetails,
  selectFormDetailStatus,
  selectFormVersionDetailStatus,
  selectFormsError,
  selectSelectedForm,
  selectSelectedFormVersion,
} from '@/redux/slices/formManagementSlice';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { formatIsoDateTime } from '@/utils/dateTime';

function MetaItem({ label, value, icon: Icon }: { label: string; value: string; icon: typeof CategoryOutlinedIcon }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <Box sx={{ display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 1.75, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.08), flexShrink: 0 }}>
        <Icon sx={{ fontSize: 19 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{value}</Typography>
      </Box>
    </Stack>
  );
}

export default function FormDetailPage({ formId }: { formId: string }) {
  const dispatch = useAppDispatch();
  const form = useAppSelector(selectSelectedForm);
  const version = useAppSelector(selectSelectedFormVersion);
  const formStatus = useAppSelector(selectFormDetailStatus);
  const versionStatus = useAppSelector(selectFormVersionDetailStatus);
  const error = useAppSelector(selectFormsError);

  React.useEffect(() => {
    void dispatch(fetchFormDetails(formId))
      .unwrap()
      .then((loadedForm) => {
        const latestVersion = loadedForm.versions[0];
        if (latestVersion) void dispatch(fetchFormVersionDetails(latestVersion.id));
      })
      .catch(() => undefined);
    return () => {
      dispatch(clearSelectedForm());
    };
  }, [dispatch, formId]);

  const published = form?.versions.some((item) => Boolean(item.published_at)) ?? false;
  const previewDraft = React.useMemo(
    () => (form && version ? versionToDraft(form, version) : null),
    [form, version],
  );
  const loading = formStatus === 'loading' || formStatus === 'idle';

  if (loading) {
    return <PageLoadingOverlay title="กำลังโหลดรายละเอียดแบบฟอร์ม" description="ระบบกำลังโหลดข้อมูล เวอร์ชัน และตัวอย่างแบบฟอร์ม" />;
  }

  if (formStatus === 'failed' || !form) {
    return (
      <Stack spacing={2.5}>
        <PageHeader title="ไม่พบแบบฟอร์ม" description="ไม่สามารถเปิดรายละเอียดแบบฟอร์มรายการนี้ได้" variant="plain" />
        <Alert severity="error">{error ?? 'โหลดรายละเอียดแบบฟอร์มไม่สำเร็จ'}</Alert>
        <Box component={Link} href="/form-management/forms" sx={{ textDecoration: 'none', alignSelf: 'flex-start' }}>
          <Button variant="soft" startIcon={ArrowBackRoundedIcon}>กลับหน้ารายการ</Button>
        </Box>
      </Stack>
    );
  }

  const latestVersion = form.versions[0] ?? null;

  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow="FORM DETAILS"
        title={form.name}
        description={`${form.code} · ดูข้อมูลและหน้าตาแบบฟอร์มก่อนนำไปใช้งาน`}
        icon={form.is_template ? ViewQuiltOutlinedIcon : DescriptionOutlinedIcon}
        actions={
          <>
            <Box component={Link} href="/form-management/forms" sx={{ textDecoration: 'none' }}>
              <Button variant="soft" color="#ffffff" startIcon={ArrowBackRoundedIcon}>กลับหน้ารายการ</Button>
            </Box>
            {!published && (
              <Box component={Link} href={`/form-management/builder?formId=${form.id}`} sx={{ textDecoration: 'none' }}>
                <Button variant="solid" color="#ffffff" startIcon={EditOutlinedIcon}>แก้ไขแบบฟอร์ม</Button>
              </Box>
            )}
          </>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard label="สถานะ" value={<Chip label={published ? 'เผยแพร่แล้ว' : 'ยังไม่เผยแพร่'} icon={published ? CheckCircleRoundedIcon : DraftsOutlinedIcon} color={published ? ACCENT.green : ACCENT.amber} variant="soft" />} icon={published ? CheckCircleRoundedIcon : DraftsOutlinedIcon} color={published ? ACCENT.green : ACCENT.amber} caption={published ? 'ล็อก schema ของฉบับที่เผยแพร่แล้ว' : 'ยังสามารถแก้ไขแบบฟอร์มได้'} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard label="ประเภท" value={form.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'} icon={form.is_template ? ViewQuiltOutlinedIcon : DescriptionOutlinedIcon} color={ACCENT.indigo} caption={form.is_template ? 'ใช้เป็นต้นแบบในการสร้าง' : 'พร้อมเตรียมไปใช้งาน'} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard label="การมองเห็น" value={form.is_private ? 'จำกัดสิทธิ์' : 'ใช้ร่วมกัน'} icon={form.is_private ? LockOutlinedIcon : PublicOutlinedIcon} color={form.is_private ? ACCENT.slate : ACCENT.teal} caption={form.is_private ? 'เฉพาะผู้เกี่ยวข้อง' : 'ผู้ใช้ที่มีสิทธิ์เข้าถึงได้'} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard label="เวอร์ชัน" value={form.versions.length} icon={HistoryRoundedIcon} color={ACCENT.blue} caption={`ล่าสุด v${latestVersion?.version_no ?? 0}`} />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={[softCard, { height: '100%', overflow: 'hidden' }]}>
            <Box sx={{ height: 6, background: `linear-gradient(90deg, ${ACCENT.violet}, ${ACCENT.cyan})` }} />
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>ข้อมูลทั่วไป</Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>
                {form.description || 'ยังไม่มีคำอธิบายสำหรับแบบฟอร์มนี้'}
              </Typography>
              <Divider sx={{ my: 2.5 }} />
              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}><MetaItem icon={CategoryOutlinedIcon} label="หมวดแบบฟอร์ม" value={form.form_categories?.name ?? 'ไม่ระบุ'} /></Grid>
                <Grid size={{ xs: 12, sm: 6 }}><MetaItem icon={FolderCopyOutlinedIcon} label="หน่วยงานเจ้าของ" value={form.departments?.name ?? 'ฟอร์มส่วนกลาง'} /></Grid>
                <Grid size={{ xs: 12, sm: 6 }}><MetaItem icon={CalendarMonthOutlinedIcon} label="วันที่สร้าง" value={formatIsoDateTime(form.created_at)} /></Grid>
                <Grid size={{ xs: 12, sm: 6 }}><MetaItem icon={HistoryRoundedIcon} label="แก้ไขล่าสุด" value={formatIsoDateTime(form.updated_at ?? form.created_at)} /></Grid>
              </Grid>
              <Divider sx={{ my: 2.5 }} />
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25 }}>
                <SellOutlinedIcon sx={{ color: ACCENT.blue }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>แท็ก</Typography>
              </Stack>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {form.tags.length ? form.tags.map((tag) => <Chip key={tag.id} label={tag.name} color={ACCENT.blue} variant="plain" />) : <Typography variant="body2" color="text.secondary">ยังไม่ได้กำหนดแท็ก</Typography>}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={[softCard, { height: '100%' }]}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>ประวัติเวอร์ชัน</Typography>
                <Chip label={`${form.versions.length} เวอร์ชัน`} color={ACCENT.blue} variant="plain" size="sm" />
              </Stack>
              <Stack divider={<Divider flexItem />}>
                {form.versions.length ? form.versions.map((item) => (
                  <Stack key={item.id} direction="row" spacing={1.25} sx={{ py: 1.5, alignItems: 'center' }}>
                    <Avatar sx={{ width: 38, height: 38, bgcolor: alpha(item.published_at ? ACCENT.green : ACCENT.amber, 0.1), color: item.published_at ? ACCENT.green : ACCENT.amber, fontSize: 12, fontWeight: 500 }}>v{item.version_no}</Avatar>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{item.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{formatIsoDateTime(item.created_at)}</Typography>
                    </Box>
                    <Chip label={item.published_at ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'} color={item.published_at ? ACCENT.green : ACCENT.amber} variant="soft" size="sm" />
                  </Stack>
                )) : <Typography variant="body2" color="text.secondary">ยังไม่มีเวอร์ชัน</Typography>}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2, justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>ตัวอย่างแบบฟอร์ม</Typography>
            <Typography variant="body2" color="text.secondary">หน้าตาเดียวกับที่ผู้ประเมินจะเห็น แสดงแบบอ่านอย่างเดียว</Typography>
          </Box>
          {latestVersion && <Chip label={`แสดง v${latestVersion.version_no}`} color={ACCENT.violet} variant="smooth" />}
        </Stack>
        {versionStatus === 'loading' || versionStatus === 'idle' ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={190} />
            <Skeleton variant="rounded" height={320} />
          </Stack>
        ) : previewDraft ? (
          <Box sx={{ maxWidth: 920, mx: 'auto' }}>
            <FormRenderer draft={previewDraft} formData={{}} onChange={() => undefined} readOnly />
          </Box>
        ) : (
          <Alert severity={versionStatus === 'failed' ? 'error' : 'info'}>
            {versionStatus === 'failed' ? 'โหลดตัวอย่างแบบฟอร์มไม่สำเร็จ' : 'ยังไม่มีเวอร์ชันสำหรับแสดงตัวอย่าง'}
          </Alert>
        )}
      </Box>
    </Stack>
  );
}
