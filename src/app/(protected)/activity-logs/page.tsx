import { redirect } from 'next/navigation';

export default function SystemPage() {
  redirect('/activity-logs/audit-log');
}
