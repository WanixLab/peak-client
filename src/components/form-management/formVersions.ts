import type { FormDto, FormVersionSummaryDto } from '@/models';
import { ACTIVE_STATUS_CODE, PUBLISHED_STATUS_CODE } from '@/models';

/**
 * Reading a form's version list.
 *
 * A form carries every version it has ever had, so "is this usable?" is always
 * a question about the versions rather than the form row itself:
 *  - a *published* version has a `published_at`,
 *  - an *active* version is published **and** still carries `PUBLISHED` status (or legacy `ACTIVE`)
 *    (a published version can later be deactivated),
 *  - anything without `published_at` is the editable draft.
 *
 * `forms/page.tsx` and `templates/page.tsx` both read versions this way, so the
 * rules live here rather than being restated per page.
 */

/** Versions that have been published, newest first (API order). */
export const publishedVersions = (form: FormDto) =>
  form.versions.filter((version) => Boolean(version.published_at));

/** Published versions that are still switched on — what a user actually gets. */
export const isLiveVersion = (version: FormVersionSummaryDto) =>
  Boolean(version.published_at) &&
  [PUBLISHED_STATUS_CODE, ACTIVE_STATUS_CODE].includes(version.statuses?.code ?? '');

export const activeVersions = (form: FormDto) =>
  publishedVersions(form).filter(isLiveVersion);

/** The single editable draft, if the form has one. */
export const draftVersion = (form: FormDto) =>
  form.versions.find((version) => !version.published_at) ?? null;

/** Newest version of any kind — the list row's "last touched" reference. */
export const latestVersion = (form: FormDto) => form.versions[0] ?? null;

/** Does this form have a version people can use right now? */
export const isPublished = (form: FormDto) => activeVersions(form).length > 0;

/**
 * Best version to render a preview from: prefer one that is live, fall back to
 * any published one, and finally to whatever exists so a draft-only form still
 * previews.
 */
export const latestPreviewVersion = (form: FormDto) =>
  activeVersions(form)[0] ?? publishedVersions(form)[0] ?? form.versions[0] ?? null;

/** Client-side form code for a newly created form — the API does not mint one. */
export function generateFormCode(): string {
  const randomPart = (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2))
    .replaceAll('-', '')
    .slice(0, 8)
    .toUpperCase();
  return `FORM-${Date.now().toString(36).toUpperCase()}-${randomPart}`;
}
