import PageSkeleton from '@/components/common/PageSkeleton';

export default function Loading() {
  return <PageSkeleton filter={{ fields: 4, toggle: true }} variant="cards" kpis={4} />;
}
