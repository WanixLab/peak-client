import { notFound } from 'next/navigation';
import DevLoginPanel from './DevLoginPanel';

/** Dev-only quick login: hidden (404) in production builds. */
export default function LoginDevPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <DevLoginPanel />;
}
