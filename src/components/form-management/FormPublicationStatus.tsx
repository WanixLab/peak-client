"use client";

import { Box, Stack, Typography } from "@mui/material";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PauseCircleOutlineRoundedIcon from "@mui/icons-material/PauseCircleOutlineRounded";
import RemoveCircleOutlineRoundedIcon from "@mui/icons-material/RemoveCircleOutlineRounded";
import Chip, { type ChipVariant } from "@/components/common/Chip";
import {
  ARCHIVED_STATUS_CODE,
  type FormDto,
  type FormVersionSummaryDto,
} from "@/models";
import { activeVersions, draftVersion, isLiveVersion } from "./formVersions";
import { STATUS_COLORS } from '@/config';

export function VersionStatusChip({
  version,
  variant = "plain",
}: {
  version: FormVersionSummaryDto;
  variant?: ChipVariant;
}) {
  const draft = !version.published_at;
  const live = isLiveVersion(version);
  return (
    <Chip
      label={draft ? "ฉบับร่าง" : live ? "พร้อมใช้งาน" : "ปิดใช้งาน"}
      color={draft ? STATUS_COLORS.status.DRAFT : live ? STATUS_COLORS.status.ACTIVE : STATUS_COLORS.status.INACTIVE}
      icon={
        draft
          ? DraftsOutlinedIcon
          : live
            ? CheckCircleRoundedIcon
            : PauseCircleOutlineRoundedIcon
      }
      variant={variant}
      size="sm"
    />
  );
}

/**
 * Version numbers in words, e.g. "v2 ใช้งานอยู่" then a muted "v3 ฉบับร่าง".
 * The status chip carries no version number, so this sits beside it.
 */
export function VersionLine({ form }: { form: FormDto }) {
  const live = activeVersions(form)[0];
  const draft = draftVersion(form);
  // Normally one draft; if the API ever returns more, show the newest and a count.
  const extraDrafts =
    form.versions.filter((version) => !version.published_at).length - 1;
  const more = extraDrafts > 0 ? ` +${extraDrafts}` : "";
  if (!live && !draft) return <>ยังไม่มีเวอร์ชัน</>;
  if (!live) return <>v{draft!.version_no} ฉบับร่าง{more}</>;
  return (
    <>
      v{live.version_no} ใช้งานอยู่
      {draft && (
        <Box
          component="span"
          sx={{ ml: 1, color: "text.secondary", fontWeight: 400 }}
        >
          v{draft.version_no} ฉบับร่าง
          {more}
        </Box>
      )}
    </>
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
        color={STATUS_COLORS.status.ARCHIVED}
        icon={Inventory2OutlinedIcon}
        variant="plain"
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
        {/* One chip: usable now, or still a draft. Version numbers live in VersionLine. */}
        {live ? (
          <VersionStatusChip version={live} />
        ) : (
          draft && <VersionStatusChip version={draft} />
        )}
        {!live && !draft && (
          <Chip
            label="ไม่มีเวอร์ชันที่เปิดใช้งาน"
            color={STATUS_COLORS.status.NONE}
            icon={RemoveCircleOutlineRoundedIcon}
            variant="plain"
            size="sm"
          />
        )}
      </Stack>
      {explain && (live || draft) && (
        <Typography variant="caption" color="text.secondary">
          <VersionLine form={form} />
        </Typography>
      )}
    </Stack>
  );
}
