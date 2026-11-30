"use client";

import * as React from "react";
import { Box, Card, Stack, Typography } from "@mui/material";
import type { GridColDef, GridPaginationModel, GridSortModel } from "@mui/x-data-grid";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import DataTable, { orderColumn, type DataTableProps } from "@/components/common/DataTable";
import FormPublicationStatus, {
  VersionLine,
} from "@/components/form-management/FormPublicationStatus";
import type { FormDto } from "@/models";
import { softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";

/** Rows per page in list mode. */
export const LIST_PAGE_SIZE = 10;
/** Page sizes offered in list mode. */
export const LIST_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/**
 * List (table) view of forms or templates, the alternative to the card grid.
 * `page` is 1-based to match the pages' card pagination; the server pages.
 */
export default function FormListTable({
  rows,
  total,
  page,
  loading,
  onPageChange,
  onRowClick,
  renderActions,
  actionsWidth = 120,
  noRowsLabel,
  empty,
  pageSize = LIST_PAGE_SIZE,
  onPageSizeChange,
  sortModel,
  onSortModelChange,
  testId,
}: {
  rows: FormDto[];
  total: number;
  page: number;
  loading: boolean;
  onPageChange: (page: number) => void;
  onRowClick?: (row: FormDto) => void;
  renderActions?: (row: FormDto) => React.ReactNode;
  actionsWidth?: number;
  noRowsLabel: string;
  /** รายละเอียดหน้าว่างในตาราง (คำอธิบาย ไอคอน ปุ่ม) ส่งต่อให้ DataTable */
  empty?: Pick<DataTableProps<FormDto>, "noRowsDescription" | "noRowsIcon" | "noRowsActions" | "noRowsColor" | "noRowsTestId" | "loadError" | "onRetry">;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** การเรียงจากหัวคอลัมน์ (เรียงที่ server) — ไม่ส่ง = กดเรียงไม่ได้ */
  sortModel?: GridSortModel;
  onSortModelChange?: (model: GridSortModel) => void;
  /** `data-testid` of the grid root for Playwright. */
  testId?: string;
}) {
  const offset = (page - 1) * pageSize;
  const columns = React.useMemo<GridColDef<FormDto>[]>(() => {
    const base: GridColDef<FormDto>[] = [
      orderColumn<FormDto>(offset),
      {
        field: "name",
        headerName: "ชื่อแบบฟอร์ม",
        flex: 1.6,
        minWidth: 220,
                renderCell: ({ row }) => (
          <Stack sx={{ minWidth: 0, justifyContent: "center", gap: 0.25 }}>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, lineHeight: 1.4 }}
              noWrap
            >
              {row.name}
            </Typography>
            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ display: "block", lineHeight: 1.3, fontFamily: "monospace" }}
              noWrap
            >
              {row.code}
            </Typography>
          </Stack>
        ),
      },
      {
        field: "status",
        headerName: "สถานะ",
        width: 150,
                renderCell: ({ row }) => <FormPublicationStatus form={row} />,
      },
      {
        field: "version",
        headerName: "เวอร์ชัน",
        flex: 1,
        minWidth: 160,
        sortable: false,
        renderCell: ({ row }) => (
          <Typography variant="body2" noWrap component="div">
            <VersionLine form={row} />
          </Typography>
        ),
      },
      {
        field: "category",
        headerName: "หมวด",
        flex: 0.8,
        minWidth: 130,
                valueGetter: (_, row) => row.form_categories?.name ?? "ไม่ระบุ",
      },
      {
        field: "department",
        headerName: "หน่วยงาน",
        flex: 0.8,
        minWidth: 130,
                valueGetter: (_, row) => row.departments?.name ?? "ทุกหน่วยงาน",
      },
      {
        field: "visibility",
        headerName: "การมองเห็น",
        width: 150,
                renderCell: ({ row }) => (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: "center", color: "text.secondary" }}
          >
            {row.is_private ? (
              <LockOutlinedIcon sx={{ fontSize: 16 }} />
            ) : (
              <PublicOutlinedIcon sx={{ fontSize: 16 }} />
            )}
            <Typography variant="body2" noWrap>
              {row.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
            </Typography>
          </Stack>
        ),
      },
      {
        field: "updated_at",
        headerName: "แก้ไขล่าสุด",
        width: 160,
                valueGetter: (_, row) =>
          formatIsoDateTime(row.updated_at ?? row.created_at),
      },
    ];
    if (renderActions)
      base.push({
        field: "actions",
        headerName: "จัดการ",
        width: actionsWidth,
        sortable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: ({ row }) => (
          <Box onClick={(event) => event.stopPropagation()}>
            {renderActions(row)}
          </Box>
        ),
      });
    return base;
  }, [actionsWidth, offset, renderActions]);

  const pagination: GridPaginationModel = {
    page: page - 1,
    pageSize,
  };

  return (
    <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}>
      <DataTable<FormDto>
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        rowCount={total}
        paginationMode="server"
        paginationModel={pagination}
        sortingMode="server"
        sortModel={sortModel ?? []}
        disableColumnSorting={!onSortModelChange}
        onSortModelChange={onSortModelChange}
        pageSizeOptions={onPageSizeChange ? LIST_PAGE_SIZE_OPTIONS : [pageSize]}
        onPaginationModelChange={(model) => {
          if (model.pageSize !== pageSize) onPageSizeChange?.(model.pageSize);
          else onPageChange(model.page + 1);
        }}
        onRowClick={onRowClick ? ({ row }) => onRowClick(row) : undefined}
        noRowsLabel={noRowsLabel}
        {...empty}
        testId={testId}
      />
    </Card>
  );
}
