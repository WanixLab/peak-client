import { GroupsProvider } from '@/components/academic-data/GroupsProvider';
export default function GroupsLayout({ children }: { children: React.ReactNode }) {
  return <GroupsProvider>{children}</GroupsProvider>;
}
