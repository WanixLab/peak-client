"use client";

import AddIcon from "@mui/icons-material/Add";
import type { SvgIconComponent } from "@mui/icons-material";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { uiPx } from '@/lib/fontScale';

/** A one-click shortcut that drops a ready-made section or question set in. */
export default function QuickTemplateCard({
  label,
  description,
  icon: Icon,
  color,
  onAdd,
  testId,
}: {
  label: string;
  description: string;
  icon: SvgIconComponent;
  color: string;
  onAdd: () => void;
  /** `data-testid` of the card button for Playwright. */
  testId?: string;
}) {
  return (
    <ButtonBase
      onClick={onAdd}
      data-testid={testId}
      sx={{
        width: "100%",
        display: "block",
        px: 1.25,
        py: 0.9,
        borderRadius: 1.25,
        color: "text.primary",
        textAlign: "left",
        transition: "background-color .15s ease",
        "&:hover": { bgcolor: "action.hover" },
        "&:hover .quick-add": { color: "text.primary" },
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: uiPx(34),
            height: uiPx(34),
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 1.25,
            bgcolor: alpha(color, 0.12),
            color,
          }}
        >
          <Icon sx={{ fontSize: 19 }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {label}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 0.25, lineHeight: 1.45 }}
          >
            {description}
          </Typography>
        </Box>
        <AddIcon
          className="quick-add"
          sx={{ flexShrink: 0, fontSize: 18, color: "text.disabled" }}
        />
      </Stack>
    </ButtonBase>
  );
}
