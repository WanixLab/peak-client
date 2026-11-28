import { NotFoundView } from '@/components/common/ErrorPages';

/**
 * 404 page. Lives at the app root, so it renders outside the protected app
 * shell (no sidebar/header). The same view is reachable directly at `/404`.
 */
export default function NotFound() {
  return <NotFoundView />;
}
