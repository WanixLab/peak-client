"use client";

import { FIELD_TYPE_META } from "@/components/form-management/builder/formBuilder";
import type { FormFieldType } from "@/models";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import AddIcon from "@mui/icons-material/Add";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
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
        gap: 1.25,
        pl: 1.25,
        pr: 0.5,
        py: 0.5,
        minHeight: 40,
        borderRadius: 2,
        cursor: "grab",
        touchAction: "none",
        transition: "background-color .15s ease",
        "&:hover": { bgcolor: "action.hover" },
        "&:active": { cursor: "grabbing" },
      }}
    >
      <Icon sx={{ fontSize: 18, color }} />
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
          sx={{ ml: "auto", color: "text.secondary" }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
