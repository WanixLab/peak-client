'use client';

import PageSkeleton from '@/components/common/PageSkeleton';

/** Shared system placeholders, matching My Evaluations without duplicating its header. */
export default function AssignmentTabSkeleton() {
  return <PageSkeleton variant="list" header={false} filter={false} kpis={4} />;
}
