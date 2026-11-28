import type { Metadata } from 'next';
import { ServerErrorView } from '@/components/common/ErrorPages';

export const metadata: Metadata = { title: '500 ระบบเกิดข้อผิดพลาด' };

/** Direct preview of the 500 page. */
export default function ServerErrorPage() {
  return <ServerErrorView />;
}
