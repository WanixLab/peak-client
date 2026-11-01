"use client";

import { Stack, Typography } from "@mui/material";
import Chip, { type ChipVariant } from "@/components/common/Chip";
import {
  ARCHIVED_STATUS_CODE,
  type FormDto,
  type FormVersionSummaryDto,
} from "@/models";
import { ACCENT } from "@/theme/accents";
import { activeVersions, draftVersion, isLiveVersion } from "./formVersions";

export function VersionStatusChip({
  version,
  variant = "soft",
}: {
  version: FormVersionSummaryDto;
  variant?: ChipVariant;
}) {
  const draft = !version.published_at;
  const live = isLiveVersion(version);
  return (
    <Chip
      label={`${draft ? "ฉบับร่าง" : live ? "พร้อมใช้งาน" : "ปิดใช้งาน"} v${version.version_no}`}
      color={draft ? ACCENT.amber : live ? ACCENT.green : ACCENT.slate}
      variant={variant}
      size="sm"
    />
  );
}

export default function FormPublicationStatus({
  form,
  explain = false,
}: {
  form: FormDto;
  explain?: boolean;
}) {
  const live = activeVersions(form)[0];
  const draft = draftVersion(form);
  if (form.statuses.code === ARCHIVED_STATUS_CODE) {
    return (
      <Chip
        label="เก็บถาวรแล้ว"
        color={ACCENT.slate}
        variant="soft"
        size="sm"
      />
    );
  }
  return (
    <Stack component="span" spacing={0.75} sx={{ minWidth: 0 }}>
      <Stack
        component="span"
        direction="row"
        sx={{ flexWrap: "wrap", gap: 0.75 }}
      >
        {live && <VersionStatusChip version={live} />}
        {draft && <VersionStatusChip version={draft} />}
        {!live && !draft && (
          <Chip
            label="ไม่มีเวอร์ชันที่เปิดใช้งาน"
            color={ACCENT.slate}
            variant="soft"
            size="sm"
          />
        )}
      </Stack>
      {explain && live && draft && (
        <Typography variant="caption" color="text.secondary">
          v{live.version_no} ยังใช้งานอยู่ · v{draft.version_no} ยังไม่เผยแพร่
        </Typography>
      )}
    </Stack>
  );
}
