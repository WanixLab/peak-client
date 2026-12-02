'use client';

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  IconButton,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { GridColDef } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/AddRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUserOutlined';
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
import type { ConsentTopicDto, ConsentTopicVisibility } from '@/models';
import * as consentService from '@/services/consentService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { richTextToPlainText } from '@/components/form-management/renderer/richText';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'เกิดข้อผิดพลาด';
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

  const [tab, setTab] = React.useState<'topics' | 'responses'>('topics');
  const [responsesTopic, setResponsesTopic] = React.useState('all');

  const openResponses = (row: ConsentTopicDto) => {
    setResponsesTopic(row.id);
    setTab('responses');
  };

  const router = useRouter();
  const openCreate = () => router.push('/settings/consent/add');
  const openEdit = (row: ConsentTopicDto) => router.push(`/settings/consent/edit/${row.id}`);

  const remove = async (row: ConsentTopicDto) => {
    if (!canManage) return;
    const confirmed = await alert.confirm(
      'ลบหัวข้อความยินยอม?',
      `ลบหัวข้อ "${row.title}" ใช่หรือไม่? ผู้ใช้จะไม่ถูกถามหัวข้อนี้อีก ส่วนคำตอบเดิมยังเก็บไว้เป็นหลักฐาน`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!confirmed) return;
    try {
      await pageLoading.run(() => consentService.remove(row.id), PAGE_LOADING.remove);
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
      renderCell: ({ row }) => <Typography variant="body2" data-testid="consent-row-version">{row.version}</Typography>,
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
          testId="consent-row-required"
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
          testId="consent-row-status"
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
  if (canManage) columns.push({
    field: 'actions',
    headerName: 'จัดการ',
    width: 110,
    align: 'center',
    headerAlign: 'center',
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    renderCell: ({ row }) => (
      <Stack direction="row" spacing={0.25} onClick={(event) => event.stopPropagation()} sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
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
              sx={{ color: 'error.main', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          </>
        )}
      </Stack>
    ),
  });

  if (table.initialLoading) return <PageSkeleton filter={{ fields: 1 }} variant="list" tabs />;

  return (
    <Stack spacing={3}>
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
        <ToastMessage message={table.error} testId="consent-error" onRetry={table.reload} />
      )}
      <FilterBar
        testId="consent"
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
          loadError={table.error} onRetry={table.reload}
          testId="consent-table"
          columns={columns}
          getRowId={(row) => row.id}
          onRowClick={({ row }) => openResponses(row)}
          rowHeight={64}
          columnHeaderHeight={52}
          noRowsLabel="ยังไม่มีหัวข้อความยินยอม"
          noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="consent-empty-add-button" onClick={openCreate}>เพิ่มหัวข้อ</Button> : undefined}
          {...table.gridProps}
        />
      </Card>
      </>
      )}

    </Stack>
  );
}
