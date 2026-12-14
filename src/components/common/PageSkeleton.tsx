'use client';

import { Box, Card, Grid, Skeleton, Stack } from '@mui/material';
import { componentsConfig } from '@/config';

export type PageSkeletonVariant = 'list' | 'cards' | 'form' | 'detail' | 'dashboard' | 'report' | 'analytics';

/** รูปร่างของ FilterBar จริงในหน้า ให้ placeholder วางช่องตรงตำแหน่ง */
export interface FilterSkeletonShape {
  /** จำนวนช่องกรอง (select/date) ถัดจากช่องค้นหา ค่าเริ่มต้น 2 */
  fields?: number;
  /** มีช่องค้นหาด้านซ้าย ค่าเริ่มต้น true */
  search?: boolean;
  /** มีปุ่มสลับมุมมองการ์ด/ตารางด้านขวา */
  toggle?: boolean;
  /** `right` = ช่องกรองชิดขวา (เช่น dashboard) */
  align?: 'left' | 'right';
}

export interface PageSkeletonProps {
  /** Shape of the page being loaded, so the placeholder matches the real layout. */
  variant?: PageSkeletonVariant;
  /** Accessible label announced while loading. */
  label?: string;
  /** Show the PageHeader placeholder. Turn off when the real header is already on screen. */
  header?: boolean;
  /** จำนวน KpiCard ที่อยู่ใต้หัวหน้า (0 = ไม่มี) ใช้กับ list, cards, detail, form */
  kpis?: number;
  /** หน้ามีแถบ Tabs ใต้หัวหน้า */
  tabs?: boolean;
  /** หน้ามี FilterBar (list, cards) ค่าเริ่มต้น true หรือส่งรูปร่างของ FilterBar ในหน้านั้น */
  filter?: boolean | FilterSkeletonShape;
  /** ฝั่งของคอลัมน์แคบใน detail: `right` (8/4, ค่าเริ่มต้น) หรือ `left` (4/8) */
  aside?: 'left' | 'right';
}

const RADIUS = componentsConfig.card.radius;

/** Bordered surface matching the app's flat cards. */
function Surface({ children, height }: { children?: React.ReactNode; height?: number | string }) {
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, height, border: '1px solid', borderColor: 'divider', borderRadius: RADIUS, boxShadow: 'none' }}>
      {children}
    </Card>
  );
}

/** Placeholder for PageHeader: icon, eyebrow, title and description. */
function HeaderSkeleton() {
  return (
    <Surface>
      <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
        <Skeleton variant="rounded" width={52} height={52} sx={{ borderRadius: 2.25, flexShrink: 0 }} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Skeleton width={120} height={16} />
          <Skeleton width="45%" height={36} />
          <Skeleton width="70%" height={20} />
        </Box>
        <Skeleton variant="rounded" width={120} height={40} sx={{ display: { xs: 'none', sm: 'block' } }} />
      </Stack>
    </Surface>
  );
}

/** เหมือน FilterBar: ช่องค้นหา 320px ชิดซ้าย ช่องกรองต่อท้าย แล้วปุ่มล้างตัวกรอง (และปุ่มสลับมุมมอง) ชิดขวา */
function FilterSkeleton({ fields = 2, search = true, toggle = false, align = 'left' }: FilterSkeletonShape) {
  const field = (key: React.Key, width: number) => (
    <Skeleton key={key} variant="rounded" height={40} sx={{ width: { xs: '100%', md: width }, flexShrink: 0 }} />
  );
  return (
    <Surface>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          flexWrap: { md: 'wrap' },
          alignItems: { md: 'center' },
          justifyContent: { md: align === 'right' ? 'flex-end' : 'flex-start' },
          gap: 1.5,
        }}
      >
        {search && field('search', 320)}
        {Array.from({ length: fields }, (_, i) => field(i, 170))}
        <Stack direction="row" spacing={1} sx={{ ml: { md: align === 'right' ? 0 : 'auto' }, justifyContent: 'flex-end', alignItems: 'center' }}>
          <Skeleton variant="rounded" width={112} height={40} />
          {toggle && <Skeleton variant="rounded" width={76} height={40} />}
        </Stack>
      </Box>
    </Surface>
  );
}

function TabsSkeleton() {
  return (
    <Stack direction="row" spacing={3} sx={{ borderBottom: 1, borderColor: 'divider', pb: 1 }}>
      {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} width={96} height={28} />)}
    </Stack>
  );
}

function KpiRowSkeleton({ count = 4 }: { count?: number }) {
  // 4 ใบต่อแถวบนจอใหญ่ เหมือน Grid ของหน้าจริง (5 ใบขึ้นไปก็แบ่งเท่ากัน)
  const lg = count >= 4 ? Math.max(12 / count, 2.4) : 12 / count;
  return (
    <Grid container spacing={2}>
      {Array.from({ length: count }, (_, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, lg }}>
          <Surface>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: 2.25 }} />
              <Skeleton width="50%" />
            </Stack>
            <Skeleton width="35%" height={44} sx={{ mt: 1 }} />
            <Skeleton width="70%" height={16} />
          </Surface>
        </Grid>
      ))}
    </Grid>
  );
}

function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Surface>
      <Stack spacing={0}>
        <Skeleton variant="rounded" height={40} sx={{ mb: 1 }} />
        {Array.from({ length: rows }, (_, i) => (
          <Stack key={i} direction="row" spacing={2} sx={{ alignItems: 'center', py: 1.25, borderTop: i ? '1px solid' : 'none', borderColor: 'divider' }}>
            <Skeleton variant="circular" width={32} height={32} sx={{ flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width="40%" />
              <Skeleton width="25%" height={14} />
            </Box>
            <Skeleton variant="rounded" width={72} height={24} sx={{ display: { xs: 'none', sm: 'block' } }} />
            <Skeleton variant="rounded" width={96} height={24} sx={{ display: { xs: 'none', md: 'block' } }} />
          </Stack>
        ))}
      </Stack>
    </Surface>
  );
}

function CardGridSkeleton() {
  return (
    <Grid container spacing={2}>
      {Array.from({ length: 6 }, (_, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, wide: 4 }}>
          <Surface>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
              <Skeleton variant="rounded" width={44} height={44} sx={{ borderRadius: 2.25 }} />
              <Box sx={{ flexGrow: 1 }}>
                <Skeleton width="70%" />
                <Skeleton width="40%" height={14} />
              </Box>
            </Stack>
            <Skeleton height={16} />
            <Skeleton width="80%" height={16} />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Skeleton variant="rounded" width={64} height={24} />
              <Skeleton variant="rounded" width={64} height={24} />
            </Stack>
          </Surface>
        </Grid>
      ))}
    </Grid>
  );
}

function FormSkeleton() {
  return (
    <Stack spacing={2}>
      {Array.from({ length: 2 }, (_, section) => (
        <Surface key={section}>
          <Skeleton width={180} height={28} sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            {Array.from({ length: 4 }, (_, i) => (
              <Grid key={i} size={{ xs: 12, md: 6 }}>
                <Skeleton width={100} height={16} />
                <Skeleton variant="rounded" height={44} />
              </Grid>
            ))}
          </Grid>
        </Surface>
      ))}
      {/* กล่องปุ่มท้ายฟอร์ม (FormActionBar) */}
      <Surface>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Skeleton variant="rounded" width={96} height={40} />
          <Skeleton variant="rounded" width={120} height={40} />
        </Stack>
      </Surface>
    </Stack>
  );
}

function DetailSkeleton({ aside = 'right' }: { aside?: 'left' | 'right' }) {
  return (
    <Grid container spacing={2} direction={aside === 'left' ? 'row-reverse' : 'row'}>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Surface>
          <Skeleton width={200} height={28} sx={{ mb: 2 }} />
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={56} sx={{ mb: 1.25 }} />
          ))}
        </Surface>
      </Grid>
      <Grid size={{ xs: 12, lg: 4 }}>
        <Surface>
          <Skeleton width={140} height={28} sx={{ mb: 2 }} />
          {Array.from({ length: 5 }, (_, i) => (
            <Stack key={i} direction="row" sx={{ justifyContent: 'space-between', py: 0.75 }}>
              <Skeleton width="35%" />
              <Skeleton width="40%" />
            </Stack>
          ))}
        </Surface>
      </Grid>
    </Grid>
  );
}

function DashboardSkeleton() {
  const panel = (height: number) => (
    <Surface>
      <Skeleton width={90} height={16} />
      <Skeleton width="45%" height={30} />
      <Skeleton width="60%" height={18} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" height={height} />
    </Surface>
  );
  return (
    <Stack spacing={2.5}>
      <KpiRowSkeleton />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>{panel(300)}</Grid>
        <Grid size={{ xs: 12, lg: 4 }}>{panel(300)}</Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>{panel(280)}</Grid>
        <Grid size={{ xs: 12, lg: 6 }}>{panel(280)}</Grid>
      </Grid>
    </Stack>
  );
}

/** Report page: KPI row, filter bar, trend (7) + breakdown (5) charts, then a 3-column card grid. */
function ReportSkeleton({ filter }: { filter: FilterSkeletonShape }) {
  const panel = (
    <Surface>
      <Skeleton width="40%" height={28} />
      <Skeleton width="65%" height={18} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" height={260} />
    </Surface>
  );
  return (
    <Stack spacing={2.5}>
      <KpiRowSkeleton />
      <FilterSkeleton {...filter} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>{panel}</Grid>
        <Grid size={{ xs: 12, lg: 5 }}>{panel}</Grid>
      </Grid>
      <CardGridSkeleton />
    </Stack>
  );
}

/** Analytics tab: KPI row, filter bar, distribution (8) + ranking (4) charts, then a table. */
function AnalyticsSkeleton({ filter }: { filter: FilterSkeletonShape }) {
  const panel = (
    <Surface>
      <Skeleton width="40%" height={28} />
      <Skeleton width="65%" height={18} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" height={240} />
    </Surface>
  );
  return (
    <Stack spacing={2.5}>
      <KpiRowSkeleton />
      <FilterSkeleton {...filter} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>{panel}</Grid>
        <Grid size={{ xs: 12, lg: 4 }}>{panel}</Grid>
      </Grid>
      <TableSkeleton rows={5} />
    </Stack>
  );
}

/**
 * Non-blocking page placeholder shaped like the page being loaded.
 *
 * Use it for route transitions and first data loads. Keep
 * `PageLoadingOverlay` for blocking work such as saving or importing.
 */
export default function PageSkeleton({ variant = 'list', label = 'กำลังโหลดข้อมูล', header = true, kpis = 0, tabs = false, filter = true, aside }: PageSkeletonProps) {
  const ownKpis = variant === 'dashboard' || variant === 'report' || variant === 'analytics';
  const filterShape: FilterSkeletonShape = typeof filter === 'object' ? filter : {};
  return (
    <Stack spacing={2.5} role="status" aria-live="polite" aria-label={label} aria-busy="true">
      {header && <HeaderSkeleton />}
      {tabs && <TabsSkeleton />}
      {!ownKpis && kpis > 0 && <KpiRowSkeleton count={kpis} />}
      {variant === 'list' && (
        <>
          {filter && <FilterSkeleton {...filterShape} />}
          <TableSkeleton />
        </>
      )}
      {variant === 'cards' && (
        <>
          {filter && <FilterSkeleton {...filterShape} />}
          <CardGridSkeleton />
        </>
      )}
      {variant === 'form' && <FormSkeleton />}
      {variant === 'detail' && <DetailSkeleton aside={aside} />}
      {variant === 'analytics' && <AnalyticsSkeleton filter={filterShape} />}
      {variant === 'report' && <ReportSkeleton filter={filterShape} />}
      {variant === 'dashboard' && (
        <>
          <FilterSkeleton {...filterShape} />
          <DashboardSkeleton />
        </>
      )}
    </Stack>
  );
}
