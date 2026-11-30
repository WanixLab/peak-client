'use client';

import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import type { ReactNode } from 'react';
import { ToastMessage } from '@/components/common/AppToast';
import EmptyState, { type EmptyStateProps } from '@/components/common/EmptyState';
import RetryButton from '@/components/common/RetryButton';
import { ACCENT } from '@/theme/accents';

interface LoadErrorStateProps extends Partial<Omit<EmptyStateProps, 'actions'>> {
  /** Server/error text — shown as a toast, not inline. */
  message?: ReactNode;
  onRetry?: () => void;
  /** Extra actions next to the retry button (e.g. back). */
  actions?: ReactNode;
  /** `data-testid` of the retry button. */
  retryTestId?: string;
}

/** Failed-load placeholder: error goes to a toast, page shows an EmptyState with a red retry button. */
export default function LoadErrorState({ message, onRetry, actions, retryTestId, title = 'โหลดข้อมูลไม่สำเร็จ', description = 'กรุณาลองใหม่อีกครั้ง', ...rest }: LoadErrorStateProps) {
  return (
    <>
      {message && <ToastMessage message={message} position="top-center" />}
      <EmptyState icon={ErrorOutlineRoundedIcon} color={ACCENT.red} title={title} description={description}
        actions={(onRetry || actions) && <>{onRetry && <RetryButton onClick={onRetry} data-testid={retryTestId} />}{actions}</>} {...rest} />
    </>
  );
}
