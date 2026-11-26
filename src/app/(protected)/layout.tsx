import AuthGuard from '@/components/auth/AuthGuard';
import ConsentGate from '@/components/auth/ConsentGate';
import AppLayout from '@/components/layout/AppLayout';
import MenuPermission from '@/components/layout/MenuPermission';

/**
 * Layout for all authenticated screens. Guards access, asks for any pending
 * PDPA consent, then renders the
 * shared app shell (header + sidebar) around each page.
 */
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <ConsentGate>
        <MenuPermission>
          <AppLayout>{children}</AppLayout>
        </MenuPermission>
      </ConsentGate>
    </AuthGuard>
  );
}
