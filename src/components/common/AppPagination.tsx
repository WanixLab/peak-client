'use client';

import { Box, IconButton, Pagination, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FirstPageRoundedIcon from '@mui/icons-material/FirstPageRounded';
import LastPageRoundedIcon from '@mui/icons-material/LastPageRounded';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { uiPx } from '@/lib/fontScale';

export interface AppPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /**
   * `data-testid` prefix for Playwright: the bar gets `<testId>`, buttons
   * `-first-button`, `-prev-button`, `-next-button`, `-last-button` (the
   * mobile icon versions `-prev-icon-button` / `-next-icon-button`) and the
   * page numbers sit in `-pages` (pick one with `getByRole('button', { name: 'page 2' })`).
   */
  testId?: string;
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
  testId,
}: AppPaginationProps) {
  const tid = (suffix: string) => (testId ? `${testId}-${suffix}` : undefined);
  if (total <= 0) return null;

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const firstVisibleItem = (currentPage - 1) * pageSize + 1;
  const lastVisibleItem = Math.min(currentPage * pageSize, total);
  // ปุ่มไปหน้าแรก/หน้าสุดท้าย — ไอคอนล้วนเพื่อไม่ให้แถวยาวเกินไป
  const edgeButton = (label: string, target: number, disabled: boolean, Icon: typeof FirstPageRoundedIcon, mobileOnly = false, testIdSuffix?: string) => (
    <Tooltip title={label}>
      <Box component="span" sx={mobileOnly ? { display: { xs: 'inline-flex', sm: 'none' } } : undefined}>
        <IconButton
          size="small"
          aria-label={label}
          disabled={disabled}
          data-testid={testIdSuffix ? tid(testIdSuffix) : undefined}
          onClick={() => onPageChange(target)}
          sx={(theme) => ({ width: uiPx(34), height: uiPx(34), color: 'primary.main', '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.1) }, '&.Mui-disabled': { color: alpha(theme.palette.primary.main, 0.3) } })}
        >
          <Icon fontSize="small" />
        </IconButton>
      </Box>
    </Tooltip>
  );

  return (
    <Box
      data-testid={testId}
      sx={(theme) => ({
        width: '100%',
        maxWidth: 920,
        mx: 'auto',
        alignSelf: 'center',
        px: { xs: 1.25, sm: 2.25 },
        py: { xs: 1.25, sm: 1.5 },
        borderRadius: { xs: 3, sm: 99 },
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

        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          {edgeButton('หน้าแรก', 1, currentPage === 1, FirstPageRoundedIcon, false, 'first-button')}
          {edgeButton('ก่อนหน้า', currentPage - 1, currentPage === 1, ChevronLeftIcon, true, 'prev-icon-button')}
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Button variant="ghost" size="sm" startIcon={ChevronLeftIcon} disabled={currentPage === 1} data-testid={tid('prev-button')} onClick={() => onPageChange(currentPage - 1)}>
              ก่อนหน้า
            </Button>
          </Box>

          {/* มือถือ: แสดงเป็น "หน้า x / n" แทนเลขหน้าเพื่อไม่ให้ล้นบรรทัด */}
          <Typography variant="body2" sx={{ display: { xs: 'block', sm: 'none' }, px: 1.5, fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
            หน้า {currentPage} / {pageCount}
          </Typography>

          <Pagination
            page={currentPage}
            count={pageCount}
            onChange={(_, nextPage) => onPageChange(nextPage)}
            data-testid={tid('pages')}
            hidePrevButton
            hideNextButton
            siblingCount={0}
            boundaryCount={1}
            sx={(theme) => ({
              display: { xs: 'none', sm: 'block' },
              '& .MuiPagination-ul': { flexWrap: 'nowrap' },
              '& .MuiPaginationItem-root': {
                minWidth: uiPx(34),
                height: uiPx(34),
                mx: 0.25,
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
                background: theme.palette.primary.main,
                boxShadow: `0 0 0 4px ${alpha(theme.palette.primary.main, 0.12)}, 0 8px 18px -8px ${alpha(theme.palette.primary.main, 0.9)}`,
                '&:hover': {
                  background: theme.palette.primary.main,
                },
              },
              '& .MuiPaginationItem-ellipsis': {
                color: 'text.disabled',
              },
            })}
          />

          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Button variant="ghost" size="sm" endIcon={ChevronRightIcon} disabled={currentPage === pageCount} data-testid={tid('next-button')} onClick={() => onPageChange(currentPage + 1)}>
              ถัดไป
            </Button>
          </Box>
          {edgeButton('ถัดไป', currentPage + 1, currentPage === pageCount, ChevronRightIcon, true, 'next-icon-button')}
          {edgeButton('หน้าสุดท้าย', pageCount, currentPage === pageCount, LastPageRoundedIcon, false, 'last-button')}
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
