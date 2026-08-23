import { redirect } from 'next/navigation';

/**
 * Landing route for the builder menu.
 *
 * The menu catalog in the database stores this parent path only — the sidebar
 * renders it as a real link — while the builder itself lives in `add/` and
 * `edit/[id]/`. Opening the menu means "create a form", so send it there.
 *
 * Permission still resolves against `/form-management/builder`:
 * `resolvePagePermission` strips the `add` / `edit` segment (`OPERATION_ROUTES`)
 * and matches this same menu entry, requiring MANAGE for both.
 */
export default function FormBuilderPage() {
  redirect('/form-management/builder/add');
}
