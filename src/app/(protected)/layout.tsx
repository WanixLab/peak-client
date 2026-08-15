import AuthGuard from '@/components/auth/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import MenuPermission from '@/components/layout/MenuPermission';

/**
 * Layout for all authenticated screens. Guards access, then renders the
 * shared app shell (header + sidebar) around each page.
 */
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <MenuPermission>
        <AppLayout>{children}</AppLayout>
      </MenuPermission>
    </AuthGuard>
  );
}
