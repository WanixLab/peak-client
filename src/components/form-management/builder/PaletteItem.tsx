"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import AddIcon from "@mui/icons-material/Add";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";
import { uiPx } from '@/lib/fontScale';

/**
 * One draggable entry of the builder's question library — a plain question
 * type or a ready-scored preset. `data` is what the canvas reads on drop.
 */
export default function PaletteItem({
  dndId,
  data,
  icon: Icon,
  color,
  label,
  description,
  onAdd,
  testId,
}: {
  dndId: string;
  data: Record<string, unknown>;
  icon: SvgIconComponent;
  color: string;
  label: string;
  /** Shown as a tooltip on the label, for presets whose name needs a hint. */
  description?: string;
  onAdd: () => void;
  /** `data-testid` of the draggable row; its add button gets `<testId>-add-button`. */
  testId?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: dndId, data: { kind: "palette", ...data } });
  const text = (
    <Typography variant="body2" sx={{ fontWeight: 500 }}>
      {label}
    </Typography>
  );
  return (
    <Box
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-testid={testId}
      sx={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.35 : 1,
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        pl: 1.25,
        pr: 0.5,
        py: 0.5,
        minHeight: uiPx(40),
        borderRadius: 1.25,
        cursor: "grab",
        touchAction: "none",
        transition: "background-color .15s ease",
        "&:hover": { bgcolor: "action.hover" },
        "&:active": { cursor: "grabbing" },
      }}
    >
      <Icon sx={{ fontSize: 18, color }} />
      {description ? (
        <Tooltip title={description} placement="left">
          {text}
        </Tooltip>
      ) : (
        text
      )}
      <Tooltip title="เพิ่มคำถามนี้">
        <IconButton
          size="small"
          aria-label={`เพิ่มคำถาม ${label}`}
          data-testid={testId ? `${testId}-add-button` : undefined}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onAdd();
          }}
          sx={{ ml: "auto", color: "text.secondary" }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
