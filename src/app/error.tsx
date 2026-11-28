'use client';

import { useEffect } from 'react';
import { ServerErrorView } from '@/components/common/ErrorPages';

/**
 * Runtime error page (the App Router equivalent of a 500). Catches errors from
 * the route tree below the root layout and renders in place of it — so the
 * app shell (sidebar/header) is not shown. `reset` retries the failed render.
 * The same view is reachable directly at `/500`.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Replace with a real error-reporting service (Sentry, etc.) in production.
    console.error(error);
  }, [error]);

  return <ServerErrorView onRetry={reset} detail={error.digest ? `Ref: ${error.digest}` : undefined} />;
}
