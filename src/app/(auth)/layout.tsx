'use client';

import AuthShell from '@/components/auth/AuthShell';

/** Public auth screens share the animated aurora shell (see AuthShell). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
