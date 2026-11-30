'use client';

import * as React from 'react';
import StoreProvider from '@/redux/StoreProvider';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { AlertProvider } from '@/components/alert/AlertProvider';
import { PageLoadingHost } from '@/components/common/pageLoading';
import { AppToaster } from '@/components/common/AppToast';
import AuthInitializer from './AuthInitializer';

/**
 * Root client providers, composed in order:
 *   Redux store -> MUI/emotion theme -> session restore -> global alert dialog
 *   + global page-loading overlay (see `pageLoading`) + toast host (see `AppToast`).
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <ThemeRegistry>
        <AuthInitializer>
          <AlertProvider>
            {children}
            <PageLoadingHost />
            <AppToaster />
          </AlertProvider>
        </AuthInitializer>
      </ThemeRegistry>
    </StoreProvider>
  );
}
