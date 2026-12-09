import { notFound } from 'next/navigation';
import { appConfig } from '@/config';
import { isDevToolsEnv } from '@/lib/devTools';
import DevLoginPanel from './DevLoginPanel';

/**
 * Dev-only quick login: open on local and dev only (404 on uat and production).
 * Gated on the app env, not NODE_ENV, since every built image runs with NODE_ENV=production.
 */
export default function LoginDevPage() {
  if (!isDevToolsEnv(appConfig.env)) notFound();
  return <DevLoginPanel />;
}
