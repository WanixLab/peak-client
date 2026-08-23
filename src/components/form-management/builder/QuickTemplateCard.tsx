"use client";

import { ACCENT } from "@/theme/accents";
import AddIcon from "@mui/icons-material/Add";
import { Box, Paper, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

/** A one-click shortcut that drops a ready-made section or question set in. */
export default function QuickTemplateCard({
  label,
  description,
  onAdd,
}: {
  label: string;
  description: string;
  onAdd: () => void;
}) {
  return (
    <Paper
      component="button"
      type="button"
      onClick={onAdd}
      variant="outlined"
      sx={(theme) => ({
        width: "100%",
        p: 1.1,
        borderRadius: 2,
        borderColor: theme.palette.divider,
        bgcolor: "background.paper",
        color: "text.primary",
        font: "inherit",
        textAlign: "left",
        cursor: "pointer",
        transition: "border-color .18s ease, background-color .18s ease",
        "&:hover": {
          borderColor: alpha(ACCENT.violet, 0.65),
          bgcolor: alpha(ACCENT.violet, 0.075),
        },
      })}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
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
          sx={{ flexShrink: 0, fontSize: 19, color: "text.secondary" }}
        />
      </Stack>
    </Paper>
  );
}
