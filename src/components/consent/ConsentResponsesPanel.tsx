'use client';

import * as React from 'react';
import { Alert, Avatar, Box, Card, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { GridColDef } from '@mui/x-data-grid';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CancelIcon from '@mui/icons-material/HighlightOffRounded';
import UpdateIcon from '@mui/icons-material/UpdateRounded';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import { useDebounced, useServerTable } from '@/components/common/useServerTable';
import { STATUS_COLORS } from '@/config';
import type { ConsentResponseAnswer, ConsentResponseDto, ConsentTopicDto } from '@/models';
import * as consentService from '@/services/consentService';
import { softCard } from '@/theme/surfaces';
import { userTypeColor } from '@/theme/userTypeColors';
import { formatThaiDate } from '@/utils/buddhistYear';

function formatRespondedAt(value: string): string {
  const time = value.match(/[T ](\d{2}:\d{2})/)?.[1];
  return `${formatThaiDate(value.slice(0, 10))}${time ? ` ${time} น.` : ''}`;
}

function initials(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

/** Profile photo, or initials tinted by user type (same treatment as the user management page). */
function UserAvatar({ row, size = 36 }: { row: ConsentResponseDto; size?: number }) {
  const color = userTypeColor(row.user_type_code);
  const url = row.profile_url;
  return (
    <Tooltip title={row.user_type_name ?? ''} disableHoverListener={!row.user_type_name}>
      <Avatar
        src={url ?? undefined}
        alt={row.name}
        sx={{
          width: size,
          height: size,
          flexShrink: 0,
          fontSize: size * 0.34,
          fontWeight: 700,
          letterSpacing: 0.4,
          ...(url
            ? { bgcolor: 'action.hover', border: '2px solid', borderColor: 'background.paper' }
            : { color, background: alpha(color, 0.12), border: `1px solid ${alpha(color, 0.24)}` }),
        }}
      >
        {initials(row.name)}
      </Avatar>
    </Tooltip>
  );
}

/** Chip for one answer: accepted / declined on the current version, or an older version awaiting confirmation. */
function AnswerChip({ row }: { row: ConsentResponseDto }) {
  if (row.topic_version !== row.topic_current_version) {
    return (
      <Tooltip title={`ตอบไว้ที่เวอร์ชัน ${row.topic_version} (${row.is_accepted ? 'ยินยอม' : 'ไม่ยินยอม'}) ยังไม่ได้ยืนยันเวอร์ชัน ${row.topic_current_version}`}>
        <Box component="span">
          <Chip size="sm" variant="soft" icon={UpdateIcon} color={STATUS_COLORS.consent.OUTDATED} label="รอยืนยันใหม่" />
        </Box>
      </Tooltip>
    );
  }
  return row.is_accepted ? (
    <Chip size="sm" variant="soft" icon={CheckCircleIcon} color={STATUS_COLORS.consent.ACCEPTED} label="ยินยอม" />
  ) : (
    <Chip size="sm" variant="soft" icon={CancelIcon} color={STATUS_COLORS.consent.DECLINED} label="ไม่ยินยอม" />
  );
}

/**
 * Who consented to what — each user's latest answer to each topic. Search by
 * person to see everything one user has agreed to.
 */
export default function ConsentResponsesPanel({
  topicFilter,
  onTopicFilterChange,
}: {
  /** Topic id, or `all`. */
  topicFilter: string;
  onTopicFilterChange: (value: string) => void;
}) {
  const [search, setSearch] = React.useState('');
  const [answer, setAnswer] = React.useState<ConsentResponseAnswer>('all');
  const [topics, setTopics] = React.useState<ConsentTopicDto[]>([]);
  const keyword = useDebounced(search.trim());

  React.useEffect(() => {
    let current = true;
    consentService
      .listPage({ page: 0, page_size: 200, sort_field: 'sort_order', sort_dir: 'asc' })
      .then((result) => current && setTopics(result.items))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);

  const table = useServerTable(
    (query) =>
      consentService.listResponses({
        page: query.page,
        page_size: query.page_size,
        keyword: keyword || undefined,
        topic_id: topicFilter === 'all' ? undefined : topicFilter,
        answer,
      }),
    { keyword, topicFilter, answer },
  );

  const firstRowNumber = table.pagination.page * table.pagination.pageSize + 1;
  const columns: GridColDef<ConsentResponseDto>[] = [
    {
      field: 'row_number',
      headerName: 'ลำดับ',
      width: 80,
      align: 'center',
      headerAlign: 'center',
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: ({ row }) => (
        <Typography variant="body2" color="text.secondary" data-testid="consent-response-row-number">
          {firstRowNumber + table.rows.indexOf(row)}
        </Typography>
      ),
    },
    {
      field: 'name',
      headerName: 'ผู้ใช้',
      flex: 1,
      minWidth: 240,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0, height: '100%' }}>
          <UserAvatar row={row} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="body2"
              noWrap
              data-testid="consent-response-row-name"
              onClick={() => setSearch(row.username)}
              sx={{ fontWeight: 600, cursor: 'pointer', '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}
              title="ดูความยินยอมทั้งหมดของผู้ใช้นี้"
            >
              {row.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', lineHeight: 1.5 }}>
              {row.username}
            </Typography>
            <Typography variant="caption" color="text.disabled" noWrap sx={{ display: 'block', lineHeight: 1.5 }}>
              {row.email}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'topic_title',
      headerName: 'หัวข้อ',
      flex: 1,
      minWidth: 200,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack sx={{ minWidth: 0, justifyContent: 'center', height: '100%' }}>
          <Typography variant="body2" noWrap>
            {row.topic_title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {row.topic_code}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'is_accepted',
      headerName: 'คำตอบ',
      width: 150,
      sortable: false,
      renderCell: ({ row }) => <AnswerChip row={row} />,
    },
    {
      field: 'topic_version',
      headerName: 'เวอร์ชันที่ตอบ',
      width: 120,
      align: 'center',
      headerAlign: 'center',
      sortable: false,
      renderCell: ({ row }) => <Typography variant="body2">{row.topic_version}</Typography>,
    },
    {
      field: 'responded_at',
      headerName: 'วันที่ตอบ',
      width: 180,
      sortable: false,
      renderCell: ({ row }) => <Typography variant="body2">{formatRespondedAt(row.responded_at)}</Typography>,
    },
    {
      field: 'ip_address',
      headerName: 'IP Address',
      width: 150,
      sortable: false,
      renderCell: ({ row }) => (
        <Typography variant="body2" color={row.ip_address ? 'text.primary' : 'text.disabled'} sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}>
          {row.ip_address ?? 'ไม่มีข้อมูล'}
        </Typography>
      ),
    },
  ];

  const filtered = search !== '' || topicFilter !== 'all' || answer !== 'all';

  return (
    <Stack spacing={2.5}>
      {table.error && (
        <Alert
          severity="error"
          action={
            <Button variant="ghost" size="sm" onClick={table.reload}>
              ลองใหม่
            </Button>
          }
        >
          {table.error}
        </Alert>
      )}
      <FilterBar
        testId="consent-responses"
        align="right"
        leading={
          <Box>
            <Typography variant="subtitle2" data-testid="consent-responses-total">
              คำตอบ {table.total} รายการ
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              แสดงคำตอบล่าสุดของแต่ละคนต่อแต่ละหัวข้อ ค้นหาชื่อเพื่อดูความยินยอมทั้งหมดของคนนั้น
            </Typography>
          </Box>
        }
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อ ชื่อผู้ใช้ หรืออีเมล…', minWidth: 260 }}
        filters={[
          {
            key: 'topic',
            label: 'หัวข้อ',
            value: topicFilter,
            onChange: onTopicFilterChange,
            minWidth: 200,
            options: [
              { value: 'all', label: 'ทุกหัวข้อ' },
              ...topics.map((topic) => ({ value: topic.id, label: topic.title })),
            ],
          },
          {
            key: 'answer',
            label: 'คำตอบ',
            value: answer,
            onChange: (value: string) => setAnswer(value as ConsentResponseAnswer),
            minWidth: 160,
            options: [
              { value: 'all', label: 'ทุกคำตอบ' },
              { value: 'accepted', label: 'ยินยอม' },
              { value: 'declined', label: 'ไม่ยินยอม' },
              { value: 'outdated', label: 'รอยืนยันใหม่' },
            ],
          },
        ]}
        active={filtered}
        onReset={() => {
          setSearch('');
          setAnswer('all');
          onTopicFilterChange('all');
        }}
      />
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<ConsentResponseDto>
          testId="consent-responses-table"
          columns={columns}
          getRowId={(row) => row.id}
          rowHeight={72}
          columnHeaderHeight={52}
          noRowsLabel={filtered ? 'ไม่พบคำตอบที่ตรงกับตัวกรอง' : 'ยังไม่มีผู้ใช้ตอบหัวข้อความยินยอม'}
          {...table.gridProps}
        />
      </Card>
    </Stack>
  );
}
