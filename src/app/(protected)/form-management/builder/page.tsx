import { redirect } from 'next/navigation';

/**
 * Old landing route of the builder menu. Forms are now created from the form
 * list (template or blank), so send bookmarks there.
 *
 * `/form-management/builder/add` and `/edit/[id]` resolve permission against
 * the forms menu: `RENAMED_ROUTE_PREFIXES` maps them to `/form-management/forms/add`
 * / `edit`, which `OPERATION_ROUTES` treats as MANAGE operations of that menu.
 */
export default function FormBuilderPage() {
  redirect('/form-management/forms');
}
