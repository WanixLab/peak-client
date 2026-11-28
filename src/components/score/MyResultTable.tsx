'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarGroup, Box, Card, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { GridColDef } from '@mui/x-data-grid';
import Chip from '@/components/common/Chip';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { initials } from '@/components/assignment/formKit';
import { evaluatorName, isSubmitted } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { deadlineText, fmtScore, resultInfo, resultKey, TargetChip, type TargetResultView } from './MyResultCard';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

type Row = TargetResultView & { id: string; info: ReturnType<typeof resultInfo> };

/** List view of the user's results — the same DataTable as the other list pages. */
export default function MyResultTable({ views, showTarget = false, loading = false, emptyDescription }: { views: TargetResultView[]; showTarget?: boolean; loading?: boolean; emptyDescription?: React.ReactNode }) {
  const router = useRouter();
  const rows = React.useMemo<Row[]>(() => views.map((view) => ({ ...view, id: resultKey(view), info: resultInfo(view) })), [views]);

  const columns = React.useMemo<GridColDef<Row>[]>(() => [
    orderColumn<Row>(),
    {
      field: 'title',
      headerName: 'งานประเมิน',
      flex: 1.8,
      minWidth: 260,
      valueGetter: (_v, row) => row.assignment.title,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="my-scores-table-row-title">{row.assignment.title}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.disabled' }}>{row.assignment.course.course_code}</Box>{' '}{row.assignment.course.name}
          </Typography>
        </Box>
      ),
    },
    ...(showTarget ? [{
      field: 'target',
      headerName: 'ผู้รับการประเมิน',
      width: 170,
      valueGetter: (_v: unknown, row: Row) => row.target.target_type,
      renderCell: ({ row }: { row: Row }) => <TargetChip view={row} />,
    } satisfies GridColDef<Row>] : []),
    {
      field: 'type',
      headerName: 'รูปแบบ',
      width: 140,
      valueGetter: (_v, row) => row.info.typeMeta.label,
      renderCell: ({ row }) => <Chip size="sm" variant="plain" color={row.info.typeMeta.color} label={row.info.typeMeta.label} />,
    },
    {
      field: 'status',
      headerName: 'สถานะ',
      width: 120,
      valueGetter: (_v, row) => row.info.statusMeta.label,
      renderCell: ({ row }) => <Chip size="sm" variant="plain" color={row.info.statusMeta.color} label={row.info.statusMeta.label} testId="my-scores-table-row-status" />,
    },
    {
      field: 'progress',
      headerName: 'ผู้ประเมิน',
      width: 190,
      valueGetter: (_v, row) => row.info.completion,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 11 } }}>
            {row.info.matches.map((match, index) => {
              const done = isSubmitted(match.task.latest_response);
              const hidden = row.assignment.is_anonymous;
              const name = evaluatorName(row.assignment, match, index);
              const photo = hidden ? undefined : match.evaluator.user.profile_url || undefined;
              return (
                <Tooltip key={match.id} title={`${hidden ? 'ไม่เปิดเผยผู้ประเมิน' : name}, ${done ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}`}>
                  <Avatar
                    src={photo}
                    alt={hidden ? 'ไม่เปิดเผยผู้ประเมิน' : name}
                    sx={{ bgcolor: hidden ? alpha(ACCENT.slate, 0.14) : alpha(done ? ACCENT.violet : ACCENT.slate, 0.16), color: hidden ? ACCENT.slate : done ? ACCENT.violet : ACCENT.slate, opacity: done ? 1 : 0.55 }}
                  >
                    {hidden ? <VisibilityOffOutlinedIcon sx={{ fontSize: 14 }} /> : initials(name)}
                  </Avatar>
                </Tooltip>
              );
            })}
          </AvatarGroup>
          <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>{row.info.submitted}/{row.info.matches.length}</Typography>
        </Stack>
      ),
    },
    {
      field: 'due',
      headerName: 'กำหนดส่ง',
      width: 160,
      valueGetter: (_v, row) => row.assignment.due_at,
      renderCell: ({ row }) => <Typography variant="body2" color="text.secondary" noWrap>{deadlineText(row.assignment)}</Typography>,
    },
    {
      field: 'score',
      headerName: 'คะแนน',
      width: 130,
      align: 'right',
      headerAlign: 'right',
      valueGetter: (_v, row) => row.info.score ?? -1,
      renderCell: ({ row }) => row.info.raw == null ? <Typography color="text.disabled" data-testid="my-scores-table-row-score">-</Typography> : (
        <Box sx={{ textAlign: 'right', lineHeight: 1.2 }} data-testid="my-scores-table-row-score">
          <Typography component="span" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmtScore(row.info.raw.got)}</Typography>
          <Typography component="span" variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}> / {fmtScore(row.info.raw.max)}</Typography>
          {row.info.raw.max !== 100 && row.info.score != null && <Typography variant="caption" color="text.disabled" sx={{ display: 'block' }}>{fmtScore(Number(row.info.score.toFixed(1)))}%</Typography>}
        </Box>
      ),
    },
    {
      field: 'result',
      headerName: 'ผลลัพธ์',
      width: 150,
      valueGetter: (_v, row) => row.info.passLabel,
      renderCell: ({ row }) => {
        const { PassIcon } = row.info;
        return (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: row.info.tone }}>
            <PassIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, color: 'inherit' }} data-testid="my-scores-table-row-result">{row.info.passLabel}</Typography>
          </Stack>
        );
      },
    },
  ], [showTarget]);

  return (
    <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}>
      <DataTable<Row>
        testId="my-scores-table"
        rows={rows}
        columns={columns}
        disableColumnMenu
        onRowClick={({ row }) => router.push(`/score/my-scores/view/${encodeURIComponent(row.id)}`)}
        noRowsLabel="ไม่พบผลประเมิน"
        noRowsDescription={emptyDescription}
        noRowsIcon={AssessmentOutlinedIcon}
        noRowsTestId="my-scores-empty"
        loading={loading}
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      />
    </Card>
  );
}
