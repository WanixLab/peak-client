"use client";

import type { BuilderFieldDraft, BuilderOptionDraft, BuilderSectionDraft, FormFieldType } from "@/models";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import ViewAgendaOutlinedIcon from "@mui/icons-material/ViewAgendaOutlined";
import { Box, IconButton, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { fieldDndId, sectionDndId } from "./builderFieldMeta";
import SortableField from "./SortableField";
import SectionHeader from "@/components/common/SectionHeader";
import { ACCENT } from "@/theme/accents";
import { alpha } from "@mui/material/styles";
import { alert } from "@/components/alert/AlertProvider";
import { sectionAnchorId } from "./SectionOutline";
import { uiPx } from '@/lib/fontScale';

/** One draggable section holding its ordered list of question cards. */
export interface SortableSectionProps {
  fields: BuilderFieldDraft[];
  section: BuilderSectionDraft;
  index: number;
  canDelete: boolean;
  selectedFieldId: string | null;
  onUpdate: (changes: Partial<BuilderSectionDraft>) => void;
  onDuplicate: () => void;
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
      id={sectionAnchorId(section.id)}
      variant="outlined"
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        borderRadius: 1.5,
        bgcolor: "background.paper",
        // กดในสารบัญแล้วเลื่อนมาไม่ให้ถูกหัวเว็บและแถบขั้นตอนบัง
        scrollMarginTop: "calc(var(--builder-guide-bottom, 72px) + 16px)",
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
            mt: { xs: 0, sm: 0.75 },
            ml: { xs: -0.5, sm: 0 },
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
        {/* ไอคอนในกรอบสีอ่อน แบบหัวข้อโซนของฟอร์มอื่นในระบบ (SectionHeader) */}
        <Box sx={{ display: { xs: "none", sm: "grid" }, placeItems: "center", width: uiPx(36), height: uiPx(36), flexShrink: 0, mt: 0.25, borderRadius: 1.25, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.1) }}>
          <ViewAgendaOutlinedIcon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 600, letterSpacing: 0.3, color: ACCENT.violet }}>
            ส่วนที่ {index + 1}
          </Typography>
          <TextField
            variant="standard"
            value={section.label}
            onChange={(event) => props.onUpdate({ label: event.target.value.replace(/\n/g, " ") })}
            placeholder={`ส่วนที่ ${index + 1}`}
            fullWidth
            // ข้อความยาวตัดขึ้นบรรทัดใหม่ให้อ่านครบบนจอเล็ก แต่ยังเป็นข้อความบรรทัดเดียว (ไม่เก็บการขึ้นบรรทัด)
            multiline
            slotProps={{
              input: { disableUnderline: true },
              htmlInput: { style: { fontSize: 17, fontWeight: 600, lineHeight: 1.4, paddingTop: 0 }, 'data-testid': 'builder-section-label-input' },
            }}
          />
          <TextField
            variant="standard"
            value={section.description}
            onChange={(event) =>
              props.onUpdate({ description: event.target.value.replace(/\n/g, " ") })
            }
            placeholder="คำอธิบายหรือคำแนะนำของส่วนนี้ (ไม่บังคับ)"
            fullWidth
            multiline
            slotProps={{ input: { disableUnderline: true, sx: { fontSize: 14, color: "text.secondary" } }, htmlInput: { 'data-testid': 'builder-section-description-input' } }}
          />
        </Box>
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ flexShrink: 0, mt: { xs: -0.5, sm: 0.5 }, mr: { xs: -0.5, sm: 0 } }}>
        <Tooltip title="ทำสำเนาส่วน">
          <IconButton
            size="small"
            aria-label="ทำสำเนาส่วน"
            onClick={() => void (async () => {
              const name = section.label || `ส่วนที่ ${index + 1}`;
              const count = section.fields.length;
              if (await alert.confirm("ทำสำเนาส่วน?", `สร้างสำเนาของ “${name}”${count ? ` พร้อมคำถาม ${count} ข้อ` : ""} ไว้ถัดจากส่วนนี้`, { icon: "info", confirmText: "ทำสำเนา", cancelText: "ยกเลิก" })) props.onDuplicate();
            })()}
            data-testid="builder-section-duplicate-button"
            sx={{ "&:hover": { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.1) } }}
          >
            <ContentCopyOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="ลบส่วน">
          <span>
            <IconButton
              size="small"
              onClick={() => void (async () => {
                const name = section.label || `ส่วนที่ ${index + 1}`;
                const count = section.fields.length;
                if (await alert.confirm("ลบส่วน?", `ลบ “${name}”${count ? ` พร้อมคำถาม ${count} ข้อในส่วนนี้` : ""} ออกจากแบบฟอร์ม`, { icon: "warning", danger: true, confirmText: "ลบ", cancelText: "ยกเลิก" })) props.onDelete();
              })()}
              disabled={!props.canDelete}
              data-testid="builder-section-delete-button"
              sx={{ color: "error.main", "&:hover": { color: "error.main", bgcolor: (theme) => alpha(theme.palette.error.main, 0.1) } }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        </Stack>
      </Stack>
      <Stack spacing={1.25} sx={{ px: { xs: 1.5, sm: 2.5 }, pb: 2.5 }}>
        <SectionHeader level={2} title="คำถามในส่วนนี้" meta={section.fields.length} />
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
