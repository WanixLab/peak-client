"use client";

import type { BuilderFieldDraft, BuilderOptionDraft, BuilderSectionDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import ViewAgendaOutlinedIcon from "@mui/icons-material/ViewAgendaOutlined";
import { Box, IconButton, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { fieldDndId, sectionDndId } from "./builderFieldMeta";
import SortableField from "./SortableField";

/** One draggable section holding its ordered list of question cards. */
export interface SortableSectionProps {
  fields: BuilderFieldDraft[];
  section: BuilderSectionDraft;
  index: number;
  canDelete: boolean;
  selectedFieldId: string | null;
  onUpdate: (changes: Partial<BuilderSectionDraft>) => void;
  onDelete: () => void;
  onSelectField: (fieldId: string) => void;
  onUpdateField: (fieldId: string, changes: Partial<BuilderFieldDraft>) => void;
  onTypeChange: (fieldId: string, type: FormFieldType) => void;
  onDuplicateField: (fieldId: string) => void;
  onDeleteField: (fieldId: string) => void;
  onAddOption: (fieldId: string) => void;
  onUpdateOption: (
    fieldId: string,
    optionId: string,
    changes: Partial<BuilderOptionDraft>,
  ) => void;
  onDeleteOption: (fieldId: string, optionId: string) => void;
}

export default function SortableSection(props: SortableSectionProps) {
  const { section, index } = props;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sectionDndId(section.id),
    data: { kind: "section", sectionId: section.id },
  });
  return (
    <Paper
      ref={setNodeRef}
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        overflow: "hidden",
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        boxShadow: "0 12px 38px -30px rgba(15,23,42,.5)",
      }}
    >
      <Box
        sx={{
          height: 5,
          bgcolor: index === 0 ? "primary.main" : alpha(ACCENT.violet, 0.55),
        }}
      />
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "flex-start", p: 2 }}
      >
        <Box
          {...attributes}
          {...listeners}
          aria-label="ลากเพื่อเรียงส่วน"
          sx={{
            mt: 1.25,
            display: "flex",
            color: "text.disabled",
            cursor: "grab",
            touchAction: "none",
          }}
        >
          <DragIndicatorIcon />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TextField
            variant="standard"
            value={section.label}
            onChange={(event) => props.onUpdate({ label: event.target.value })}
            placeholder={`ส่วนที่ ${index + 1}`}
            fullWidth
            slotProps={{
              htmlInput: { style: { fontSize: 20, fontWeight: 600 } },
            }}
          />
          <TextField
            variant="standard"
            value={section.description}
            onChange={(event) =>
              props.onUpdate({ description: event.target.value })
            }
            placeholder="คำอธิบายหรือคำแนะนำของส่วนนี้ (ไม่บังคับ)"
            fullWidth
            sx={{ mt: 0.5 }}
          />
        </Box>
        <Tooltip title="ลบส่วน">
          <span>
            <IconButton
              color="error"
              onClick={props.onDelete}
              disabled={!props.canDelete}
            >
              <DeleteOutlineIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
      <Stack spacing={1.25} sx={{ px: 2, pb: 2 }}>
        <SortableContext
          items={section.fields.map((field) => fieldDndId(field.id))}
          strategy={verticalListSortingStrategy}
        >
          {section.fields.map((field) => (
            <SortableField
                  fields={props.fields}
              key={field.id}
              field={field}
              selected={props.selectedFieldId === field.id}
              onSelect={() => props.onSelectField(field.id)}
              onUpdate={(changes) => props.onUpdateField(field.id, changes)}
              onTypeChange={(type) => props.onTypeChange(field.id, type)}
              onDuplicate={() => props.onDuplicateField(field.id)}
              onDelete={() => props.onDeleteField(field.id)}
              onAddOption={() => props.onAddOption(field.id)}
              onUpdateOption={(optionId, changes) =>
                props.onUpdateOption(field.id, optionId, changes)
              }
              onDeleteOption={(optionId) =>
                props.onDeleteOption(field.id, optionId)
              }
            />
          ))}
        </SortableContext>
        {!section.fields.length && (
          <Box
            sx={(theme) => ({
              minHeight: 108,
              display: "grid",
              placeItems: "center",
              border: "1.5px dashed",
              borderColor: alpha(theme.palette.primary.main, 0.32),
              borderRadius: 2.5,
              bgcolor: alpha(theme.palette.primary.main, 0.025),
              color: "text.secondary",
              textAlign: "center",
              px: 2,
            })}
          >
            <Box>
              <ViewAgendaOutlinedIcon sx={{ color: "primary.main", mb: 0.5 }} />
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                ลากชนิดคำถามมาวางในส่วนนี้
              </Typography>
              <Typography variant="caption">
                หรือกดชนิดคำถามด้านขวาเพื่อเพิ่มอย่างรวดเร็ว
              </Typography>
            </Box>
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
