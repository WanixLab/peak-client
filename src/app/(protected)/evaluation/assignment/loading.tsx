import PageSkeleton from '@/components/common/PageSkeleton';

export default function Loading() {
  return <PageSkeleton filter={{ fields: 3, toggle: true }} variant="cards" kpis={4} />;
}
