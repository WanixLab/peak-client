import { notFound } from 'next/navigation';
import { appConfig } from '@/config';
import DevLoginPanel from './DevLoginPanel';

/**
 * Dev-only quick login: open on every env except production (404 there).
 * Gated on the app env, not NODE_ENV, since every built image runs with NODE_ENV=production.
 */
export default function LoginDevPage() {
  if (appConfig.env === 'production') notFound();
  return <DevLoginPanel />;
}
