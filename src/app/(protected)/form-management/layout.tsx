import type { ReactNode } from 'react';
import FormManagementFieldStyles from '@/components/form-management/FormManagementFieldStyles';

export default function FormManagementLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <FormManagementFieldStyles />
      {children}
    </>
  );
}
