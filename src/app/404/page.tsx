import type { Metadata } from 'next';
import { NotFoundView } from '@/components/common/ErrorPages';

export const metadata: Metadata = { title: '404 ไม่พบหน้า' };

/** Direct preview of the 404 page. */
export default function NotFoundPage() {
  return <NotFoundView />;
}
