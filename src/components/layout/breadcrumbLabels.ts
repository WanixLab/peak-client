'use client';

import * as React from 'react';

/**
 * Display names for dynamic URL segments (record ids), so the breadcrumb shows
 * "แบบประเมินโครงงาน" instead of a UUID. Pages register the name once their
 * record has loaded; the breadcrumb reads it by the raw segment value.
 */
const labels = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Name the URL segment `segment` (usually a record id) in the breadcrumb. */
export function useBreadcrumbLabel(segment: string | number | null | undefined, label: string | null | undefined) {
  React.useEffect(() => {
    if (segment == null || !label) return;
    const key = String(segment);
    if (labels.get(key) === label) return;
    labels.set(key, label);
    emit();
  }, [segment, label]);
}

/** Re-renders the caller whenever a label changes; returns the lookup. */
export function useBreadcrumbLabels() {
  React.useSyncExternalStore(subscribe, () => version, () => version);
  return labels;
}

/** UUIDs and plain numbers are ids, never something to show a person. */
export function isIdSegment(segment: string) {
  return /^\d+$/.test(segment) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment);
}
