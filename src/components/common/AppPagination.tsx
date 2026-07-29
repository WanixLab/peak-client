'use client';

import { Box, Pagination, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';

export interface AppPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

/**
 * Shared card-list pagination. The page controls stay geometrically centered
 * while the visible-item summary remains pinned to the right.
 */
export default function AppPagination({
  page,
  pageSize,
  total,
  onPageChange,
}: AppPaginationProps) {
  if (total <= 0) return null;

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const firstVisibleItem = (currentPage - 1) * pageSize + 1;
  const lastVisibleItem = Math.min(currentPage * pageSize, total);

  return (
    <Box
      sx={(theme) => ({
        width: '100%',
        maxWidth: 920,
        mx: 'auto',
        alignSelf: 'center',
        px: { xs: 1.25, sm: 2.25 },
        py: { xs: 1.25, sm: 1.5 },
        borderRadius: 99,
        bgcolor: 'background.paper',
        boxShadow: `0 14px 32px -24px ${alpha(theme.palette.primary.main, 0.65)}`,
      })}
    >
      <Box
        sx={{
          display: { xs: 'flex', sm: 'grid' },
          flexDirection: 'column',
          gridTemplateColumns: { sm: '1fr auto 1fr' },
          alignItems: 'center',
          gap: { xs: 1, sm: 1.5 },
        }}
      >
        <Box sx={{ display: { xs: 'none', sm: 'block' } }} />

        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <Button
            variant="ghost"
            size="sm"
            startIcon={ChevronLeftIcon}
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            ก่อนหน้า
          </Button>

          <Pagination
            page={currentPage}
            count={pageCount}
            onChange={(_, nextPage) => onPageChange(nextPage)}
            hidePrevButton
            hideNextButton
            siblingCount={1}
            boundaryCount={1}
            sx={(theme) => ({
              '& .MuiPaginationItem-root': {
                minWidth: 38,
                height: 38,
                borderRadius: '50%',
                fontWeight: 700,
                color: 'text.secondary',
                transition: 'transform .18s ease, background .18s ease, box-shadow .18s ease',
                '&:hover': {
                  bgcolor: alpha(theme.palette.primary.main, 0.1),
                  color: 'primary.main',
                  transform: 'translateY(-1px)',
                },
              },
              '& .MuiPaginationItem-root.Mui-selected': {
                color: theme.palette.primary.contrastText,
                background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${ACCENT.violet})`,
                boxShadow: `0 0 0 4px ${alpha(theme.palette.primary.main, 0.12)}, 0 8px 18px -8px ${alpha(theme.palette.primary.main, 0.9)}`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${ACCENT.violet})`,
                },
              },
              '& .MuiPaginationItem-ellipsis': {
                color: 'text.disabled',
              },
            })}
          />

          <Button
            variant="ghost"
            size="sm"
            endIcon={ChevronRightIcon}
            disabled={currentPage === pageCount}
            onClick={() => onPageChange(currentPage + 1)}
          >
            ถัดไป
          </Button>
        </Stack>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            fontWeight: 400,
            whiteSpace: 'nowrap',
            justifySelf: { sm: 'end' },
          }}
        >
          แสดง {firstVisibleItem}–{lastVisibleItem} จาก {total} รายการ
        </Typography>
      </Box>
    </Box>
  );
}
