import PageSkeleton from '@/components/common/PageSkeleton';

export default function Loading() {
  return <PageSkeleton filter={{ fields: 3 }} variant="list" kpis={4} />;
}
