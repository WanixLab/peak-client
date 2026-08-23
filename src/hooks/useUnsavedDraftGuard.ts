'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { alert } from '@/components/alert/AlertProvider';

/**
 * Keeps an in-progress draft from being lost.
 *
 * Compares the live value against the last "saved" snapshot and, while they
 * differ, guards three ways out of the page:
 *  - closing the tab (`beforeunload`),
 *  - clicking any internal link (intercepted in the capture phase, so it works
 *    for links this page never rendered itself — the sidebar, the header),
 *  - `navigateAway`, which the page's own back/cancel buttons call.
 *
 * The guard steps aside once `allowNavigation` is called, so a save can push a
 * route without prompting on the way out.
 *
 * @example
 * const { navigateAway, markSaved, allowNavigation } = useUnsavedDraftGuard(draft);
 * // after a successful save:
 * markSaved(); allowNavigation(); router.push('/somewhere');
 */
export function useUnsavedDraftGuard<T>(value: T) {
  const router = useRouter();
  const [baseline, setBaseline] = React.useState(() => JSON.stringify(value));
  const allowNavigationRef = React.useRef(false);
  const hasUnsavedChanges = JSON.stringify(value) !== baseline;

  /** Accept the current value (or `next`) as the new saved state. */
  const markSaved = React.useCallback(
    (next?: T) => setBaseline(JSON.stringify(next ?? value)),
    [value],
  );

  /** Stand down for the navigation the caller is about to perform. */
  const allowNavigation = React.useCallback(() => {
    allowNavigationRef.current = true;
  }, []);

  const confirmExit = React.useCallback(async () => {
    if (!hasUnsavedChanges || allowNavigationRef.current) return true;
    return alert.confirm(
      'ออกจากหน้าสร้างแบบฟอร์ม?',
      'ข้อมูลที่แก้ไขและยังไม่ได้บันทึกจะหายไป',
      {
        icon: 'warning',
        confirmText: 'ออกโดยไม่บันทึก',
        cancelText: 'อยู่หน้านี้ต่อ',
      },
    );
  }, [hasUnsavedChanges]);

  const navigateAway = React.useCallback(
    async (href: string) => {
      if (!(await confirmExit())) return;
      allowNavigationRef.current = true;
      router.push(href);
    },
    [confirmExit, router],
  );

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowNavigationRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasUnsavedChanges]);

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const interceptInternalLink = (event: MouseEvent) => {
      if (
        allowNavigationRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        destination.href === window.location.href
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      void navigateAway(`${destination.pathname}${destination.search}${destination.hash}`);
    };
    document.addEventListener('click', interceptInternalLink, true);
    return () => document.removeEventListener('click', interceptInternalLink, true);
  }, [hasUnsavedChanges, navigateAway]);

  return { hasUnsavedChanges, navigateAway, markSaved, allowNavigation };
}
