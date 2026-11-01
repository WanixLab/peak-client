"use client";

import { useRouter, useSearchParams } from "next/navigation";
import RubricWorkspace from "@/components/form-management/rubric/RubricWorkspace";

/**
 * Rubric Config — `?formId=&versionId=` preselect the form and version (the
 * form detail page links here), and the selection is mirrored back into the
 * URL so a reload or a shared link opens the same rubric.
 */
export default function RubricConfigPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const formId = searchParams.get("formId") ?? "";
  const versionId = searchParams.get("versionId") ?? "";
  return (
    <RubricWorkspace
      initialFormId={formId}
      initialVersionId={versionId}
      backHref={formId ? `/form-management/forms/${formId}?tab=rubric` : "/form-management/forms"}
      onSelectionChange={(nextFormId, nextVersionId) =>
        router.replace(
          `/form-management/rubric?formId=${nextFormId}&versionId=${nextVersionId}`,
          { scroll: false },
        )
      }
    />
  );
}
