import PageSkeleton from '@/components/common/PageSkeleton';

export default function Loading() {
  return <PageSkeleton filter={{ fields: 5, toggle: true, belowCharts: true }} variant="report" tabs={2} />;
}
