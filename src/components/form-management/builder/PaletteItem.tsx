"use client";

import { FIELD_TYPE_META } from "@/components/form-management/builder/formBuilder";
import type { FormFieldType } from "@/models";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import AddIcon from "@mui/icons-material/Add";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { FIELD_COLORS, FIELD_ICONS, paletteDndId } from "./builderFieldMeta";

/** One draggable question type in the builder palette. */
export default function PaletteItem({
  type,
  onAdd,
}: {
  type: FormFieldType;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: paletteDndId(type),
      data: { kind: "palette", fieldType: type },
    });
  const Icon = FIELD_ICONS[type];
  const color = FIELD_COLORS[type];
  return (
    <Box
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      sx={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.35 : 1,
        display: "flex",
        alignItems: "center",
        gap: 1,
        p: 1,
        borderRadius: 2,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        cursor: "grab",
        touchAction: "none",
        transition:
          "border-color .18s ease, box-shadow .18s ease, transform .18s ease",
        "&:hover": {
          borderColor: alpha(color, 0.7),
          boxShadow: `0 6px 18px ${alpha(color, 0.12)}`,
        },
        "&:active": { cursor: "grabbing" },
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          display: "grid",
          placeItems: "center",
          borderRadius: 1.5,
          color,
          bgcolor: alpha(color, 0.1),
        }}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {FIELD_TYPE_META[type].label}
      </Typography>
      <Tooltip title="เพิ่มคำถามนี้">
        <IconButton
          size="small"
          aria-label={`เพิ่มคำถาม ${FIELD_TYPE_META[type].label}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onAdd();
          }}
          sx={{ ml: "auto", color }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
