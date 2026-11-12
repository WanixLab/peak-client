"use client";

import type { BuilderFieldDraft, BuilderOptionDraft, BuilderSectionDraft, FormFieldType } from "@/models";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import ViewAgendaOutlinedIcon from "@mui/icons-material/ViewAgendaOutlined";
import { Box, IconButton, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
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
      data-testid="builder-section"
      variant="outlined"
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        borderRadius: 1.5,
        bgcolor: "background.paper",
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "flex-start", px: { xs: 1.5, sm: 2.5 }, pt: 2, pb: 1.5 }}
      >
        <Box
          {...attributes}
          {...listeners}
          aria-label="ลากเพื่อเรียงส่วน"
          sx={{
            mt: 2.5,
            display: "flex",
            p: 0.5,
            borderRadius: 1,
            color: "text.disabled",
            cursor: "grab",
            touchAction: "none",
            "&:hover": { bgcolor: "action.hover" },
          }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, letterSpacing: 0.3 }}>
            ส่วนที่ {index + 1}
          </Typography>
          <TextField
            variant="standard"
            value={section.label}
            onChange={(event) => props.onUpdate({ label: event.target.value })}
            placeholder={`ส่วนที่ ${index + 1}`}
            fullWidth
            slotProps={{
              input: { disableUnderline: true },
              htmlInput: { style: { fontSize: 19, fontWeight: 600 }, 'data-testid': 'builder-section-label-input' },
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
            slotProps={{ input: { disableUnderline: true, sx: { fontSize: 14, color: "text.secondary" } }, htmlInput: { 'data-testid': 'builder-section-description-input' } }}
          />
        </Box>
        <Tooltip title="ลบส่วน">
          <span>
            <IconButton
              size="small"
              onClick={props.onDelete}
              disabled={!props.canDelete}
              data-testid="builder-section-delete-button"
              sx={{ mt: 1.5, "&:hover": { color: "error.main" } }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
      <Stack spacing={1.25} sx={{ px: { xs: 1.5, sm: 2.5 }, pb: 2.5 }}>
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
            sx={{
              minHeight: 96,
              display: "grid",
              placeItems: "center",
              border: "1px dashed",
              borderColor: "divider",
              borderRadius: 1.5,
              color: "text.secondary",
              textAlign: "center",
              px: 2,
            }}
          >
            <Box>
              <ViewAgendaOutlinedIcon sx={{ color: "text.disabled", mb: 0.5 }} />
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
