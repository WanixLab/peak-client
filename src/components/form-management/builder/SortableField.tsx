"use client";

import SortableOptions from "./SortableOptions";
import ConditionEditor from "./ConditionEditor";
import Button from "@/components/common/Button";
import { EVALUATION_FIELD_TYPES, FIELD_TYPE_META, hasFixedOptions, isOptionField, isScorableField, libraryFieldType, withNumberDisplay, withNumericSettings, withScoring } from "@/components/form-management/builder/formBuilder";
import type { BuilderFieldDraft, BuilderOptionDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { Box, Card, Divider, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography, Collapse } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { FIELD_COLORS, FIELD_ICONS, fieldDndId } from "./builderFieldMeta";
import SectionHeader from "@/components/common/SectionHeader";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { alert } from "@/components/alert/AlertProvider";

/**
 * One question card inside a section — drag handle, type switch, label and
 * per-type settings (options, scoring). Purely prop-driven: every edit is
 * reported upward, so the page owning the draft stays the single source.
 */
export interface SortableFieldProps {
  fields: BuilderFieldDraft[];
  field: BuilderFieldDraft;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (changes: Partial<BuilderFieldDraft>) => void;
  onTypeChange: (type: FormFieldType) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddOption: () => void;
  onUpdateOption: (
    optionId: string,
    changes: Partial<BuilderOptionDraft>,
  ) => void;
  onDeleteOption: (optionId: string) => void;
}

export default function SortableField({
  field,
  fields,
  selected,
  onSelect,
  onUpdate,
  onTypeChange,
  onDuplicate,
  onDelete,
  onAddOption,
  onUpdateOption,
  onDeleteOption,
}: SortableFieldProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: fieldDndId(field.id),
    data: { kind: "field", fieldId: field.id },
  });
  const Icon = FIELD_ICONS[field.field_type];
  const color = FIELD_COLORS[field.field_type];
  // จอเล็ก: ปุ่มทำสำเนาและลบแสดงเมื่อเปิดการ์ดแล้ว ให้ข้อความคำถามมีที่พอ
  const cardActionDisplay = { xs: selected ? "inline-flex" : "none", sm: "inline-flex" };
  const selectableFieldTypes = EVALUATION_FIELD_TYPES.includes(libraryFieldType(field.field_type))
    ? EVALUATION_FIELD_TYPES
    : [field.field_type, ...EVALUATION_FIELD_TYPES];

  return (
    <Card
      ref={setNodeRef}
      variant="outlined"
      data-testid="builder-field"
      data-field-id={field.id}
      onClick={onSelect}
      sx={(theme) => ({
        transform: CSS.Transform.toString(transform),
        transition: `${transition ?? ""}, border-color .15s ease, box-shadow .15s ease`,
        opacity: isDragging ? 0.45 : 1,
        borderRadius: 1.5,
        borderColor: selected ? alpha(theme.palette.primary.main, 0.6) : "divider",
        boxShadow: selected ? `0 0 0 3px ${alpha(theme.palette.primary.main, 0.08)}` : "none",
        bgcolor: "background.paper",
      })}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", pl: 1, pr: 1, pt: 1, pb: selected ? 0.5 : 1, cursor: selected ? "default" : "pointer" }}
      >
        <Box
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          aria-label="ลากเพื่อเรียงคำถาม"
          data-testid="builder-field-drag-handle"
          sx={{ display: "flex", p: 0.5, borderRadius: 1, color: "text.disabled", cursor: "grab", touchAction: "none", "&:hover": { bgcolor: "action.hover" } }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <Icon sx={{ fontSize: 18, color }} />
        {/* จอเล็ก: ข้อความคำถามขึ้นบรรทัดแรกเต็มความกว้าง ชนิดและสถานะอยู่บรรทัดถัดไป */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: { xs: 1.25, sm: 1.5 }, rowGap: 0.25 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            {FIELD_TYPE_META[field.field_type].label}
          </Typography>
          {/* ปิดอยู่: แสดงข้อความคำถามให้รู้ว่าเป็นข้อไหน */}
          {!selected && (
            <Typography variant="body2" sx={{ order: { xs: -1, sm: 0 }, width: { xs: "100%", sm: "auto" }, fontWeight: 600, minWidth: 0, maxWidth: "100%", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: { xs: 2, sm: 1 }, overflow: "hidden", overflowWrap: "anywhere", color: field.label ? "text.primary" : "text.disabled" }} data-testid="builder-field-summary">
              {field.label || "ยังไม่ได้ตั้งคำถาม"}
            </Typography>
          )}
          {field.is_required && (
            <Typography variant="caption" sx={{ color: "error.main" }}>จำเป็น</Typography>
          )}
          {field.scoring.enabled && (
            <Typography variant="caption" sx={{ color: ACCENT.amber, fontWeight: 500 }}>
              ให้คะแนน
            </Typography>
          )}
          {!!field.conditions?.length && (
            <Typography variant="caption" sx={{ color: "info.main" }}>{field.conditions.length} เงื่อนไข</Typography>
          )}
        </Box>
        <ExpandMoreRoundedIcon fontSize="small" sx={{ color: "text.secondary", transition: "transform .2s", transform: selected ? "rotate(180deg)" : "none" }} />
        <Tooltip title="ทำสำเนา">
          <IconButton
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              void (async () => {
                if (await alert.confirm("ทำสำเนาคำถาม?", `สร้างสำเนาของ ${`“${field.label || "คำถามนี้"}”`} ไว้ถัดจากข้อนี้`, { icon: "info", confirmText: "ทำสำเนา", cancelText: "ยกเลิก" })) onDuplicate();
              })();
            }}
            data-testid="builder-field-duplicate-button"
            sx={{ display: cardActionDisplay, "&:hover": { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.1) } }}
          >
            <ContentCopyOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="ลบคำถาม">
          <IconButton
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              void (async () => {
                if (await alert.confirm("ลบคำถาม?", `ลบ ${`“${field.label || "คำถามนี้"}”`} ออกจากแบบฟอร์ม`, { icon: "warning", danger: true, confirmText: "ลบ", cancelText: "ยกเลิก" })) onDelete();
              })();
            }}
            data-testid="builder-field-delete-button"
            sx={{ display: cardActionDisplay, color: "error.main", "&:hover": { color: "error.main", bgcolor: (theme) => alpha(theme.palette.error.main, 0.1) } }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      {/* accordion: เปิดเฉพาะคำถามที่กำลังจัดการ (เลือกอยู่) ที่เหลือพับไว้ */}
      <Collapse in={selected} unmountOnExit>
      <Stack spacing={2} sx={{ px: { xs: 1.5, sm: 2 }, pt: 1, pb: 1.5 }}>
          <SectionHeader level={2} title="รายละเอียดคำถาม" />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) clamp(150px, 34%, 220px)" },
              gap: 1.5,
            }}
          >
            <TextField
              label="ข้อความคำถาม"
              value={field.label}
              onChange={(event) => onUpdate({ label: event.target.value })}
              placeholder="พิมพ์คำถามที่ต้องการประเมิน"
              slotProps={{ htmlInput: { 'data-testid': 'builder-field-label-input' } }}
              fullWidth
              required
            />
            <TextField
              select
              label="ชนิดคำตอบ"
              value={libraryFieldType(field.field_type)}
              onChange={(event) =>
                onTypeChange(event.target.value as FormFieldType)
              }
              slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'builder-field-type-select' } as React.HTMLAttributes<HTMLDivElement> } }}
              fullWidth
            >
              {selectableFieldTypes.map((type) => (
                <MenuItem key={type} value={type}>
                  {FIELD_TYPE_META[type].label}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField
            label="คำอธิบายเพิ่มเติม"
            value={field.description}
            onChange={(event) => onUpdate({ description: event.target.value })}
            placeholder="อธิบายรายละเอียดหรือแนวทางการตอบ (ไม่บังคับ)"
            slotProps={{ htmlInput: { 'data-testid': 'builder-field-description-input' } }}
            fullWidth
          />

          {(field.field_type === "dropdown" || !isOptionField(field.field_type)) &&
            field.field_type !== "date" &&
            field.field_type !== "datetime" && (
              <TextField
                label={field.field_type === "dropdown" ? "ข้อความเมื่อยังไม่เลือก" : "ข้อความตัวอย่างในช่องกรอก"}
                value={field.placeholder}
                onChange={(event) =>
                  onUpdate({ placeholder: event.target.value })
                }
                placeholder={field.field_type === "dropdown" ? "เลือกคำตอบ" : "เช่น ระบุความคิดเห็นหรือหลักฐานประกอบ"}
                slotProps={{ htmlInput: { 'data-testid': 'builder-field-placeholder-input' } }}
                fullWidth
              />
            )}

          {(field.field_type === "text" || field.field_type === "textarea") && (
            <TextField
              type="number"
              label="จำนวนตัวอักษรสูงสุด"
              value={field.max_length ?? ""}
              placeholder="เช่น 5000"
              onChange={(event) =>
                onUpdate({
                  max_length: event.target.value
                    ? Number(event.target.value)
                    : undefined,
                })
              }
              slotProps={{ htmlInput: { min: 1, 'data-testid': 'builder-field-max-length-input' } }}
              sx={{ maxWidth: 260 }}
            />
          )}

          {libraryFieldType(field.field_type) === "number" && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
              <Typography variant="body2" color="text.secondary">รูปแบบการตอบ</Typography>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={field.field_type}
                onChange={(_, display: "number" | "linear_scale" | null) => {
                  if (display) onUpdate(withNumberDisplay(field, display));
                }}
                aria-label="รูปแบบการตอบ"
                data-testid="builder-field-number-display-toggle"
              >
                <ToggleButton value="number" sx={{ px: 2 }}>ช่องกรอก</ToggleButton>
                <ToggleButton value="linear_scale" sx={{ px: 2 }}>แถบเลื่อน</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          )}

          {field.field_type === "number" && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                type="number"
                label="ค่าต่ำสุด"
                value={field.min_value ?? ""}
                slotProps={{ htmlInput: { 'data-testid': 'builder-field-min-value-input' } }}
                placeholder="เช่น 0"
                onChange={(event) =>
                  onUpdate(withNumericSettings(field, {
                    min_value: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  }))
                }
              />
              <TextField
                type="number"
                label="ค่าสูงสุด"
                value={field.max_value ?? ""}
                slotProps={{ htmlInput: { 'data-testid': 'builder-field-max-value-input' } }}
                placeholder="เช่น 100"
                onChange={(event) =>
                  onUpdate(withNumericSettings(field, {
                    max_value: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  }))
                }
              />
            </Stack>
          )}

          {field.field_type === "star_rating" && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
              <TextField
                select
                label="จำนวนดาว"
                value={field.max_value ?? 5}
                onChange={(event) => onUpdate(withNumericSettings(field, { max_value: Number(event.target.value) }))}
                slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'builder-field-star-count-select' } as React.HTMLAttributes<HTMLDivElement> } }}
                sx={{ minWidth: 160 }}
              >
                {[3, 4, 5, 6, 7, 8, 9, 10].map((count) => (
                  <MenuItem key={count} value={count}>{count} ดวง</MenuItem>
                ))}
              </TextField>
              <FormControlLabel
                control={
                  <Switch
                    checked={field.step === 0.5}
                    onChange={(_, checked) => onUpdate(withNumericSettings(field, { step: checked ? 0.5 : 1 }))}
                    slotProps={{ input: { 'data-testid': 'builder-field-half-star-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                  />
                }
                label="ให้ครึ่งดาวได้"
              />
            </Stack>
          )}

          {field.field_type === "linear_scale" && (() => {
            // Whole numbers only: a typed "2.7" is cut to 2, an empty box stays empty.
            const toInteger = (raw: string) => (raw === "" ? undefined : Math.trunc(Number(raw)));
            const invalid =
              field.min_value !== undefined &&
              field.max_value !== undefined &&
              field.min_value >= field.max_value;
            return (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField
                  type="number"
                  label="เริ่มที่"
                  required
                  value={field.min_value ?? ""}
                  placeholder="เช่น 0"
                  onChange={(event) => onUpdate(withNumericSettings(field, { min_value: toInteger(event.target.value) }))}
                  error={invalid || field.min_value === undefined}
                  slotProps={{ htmlInput: { step: 1, inputMode: "numeric", 'data-testid': 'builder-field-scale-min-input' } }}
                  sx={{ maxWidth: { sm: 180 } }}
                />
                <TextField
                  type="number"
                  label="สูงสุดที่"
                  required
                  value={field.max_value ?? ""}
                  placeholder="เช่น 10"
                  onChange={(event) => onUpdate(withNumericSettings(field, { max_value: toInteger(event.target.value) }))}
                  error={invalid || field.max_value === undefined}
                  helperText={invalid ? "ค่าสูงสุดต้องมากกว่าค่าเริ่มต้น" : undefined}
                  slotProps={{ htmlInput: { step: 1, inputMode: "numeric", 'data-testid': 'builder-field-scale-max-input' } }}
                  sx={{ maxWidth: { sm: 180 } }}
                />
              </Stack>
            );
          })()}

          {isOptionField(field.field_type) && (
            <Stack spacing={1}>
              <SectionHeader level={2} title="ตัวเลือกคำตอบ" meta={field.options.length} />
              <SortableOptions
                options={field.options}
                fixed={hasFixedOptions(field.field_type)}
                onReorder={(options) => onUpdate({ options })}
                onUpdate={onUpdateOption}
                onDelete={onDeleteOption}
              />
              {!hasFixedOptions(field.field_type) && (
                <Button
                  variant="ghost"
                  color={ACCENT.violet}
                  startIcon={AddIcon}
                  size="sm"
                  data-testid="builder-field-option-add-button"
                  onClick={onAddOption}
                >
                  เพิ่มตัวเลือก
                </Button>
              )}
            </Stack>
          )}

          {isScorableField(field.field_type) && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.25,
                bgcolor: field.scoring.enabled ? alpha(ACCENT.amber, 0.06) : "action.hover",
                transition: "background-color .15s ease",
              }}
            >
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center" }}
                >
                  <WorkspacePremiumOutlinedIcon fontSize="small" sx={{ color: field.scoring.enabled ? ACCENT.amber : "text.disabled" }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      นำคำตอบข้อนี้ไปคิดคะแนน
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      เปิดเมื่ออยากให้คำตอบข้อนี้กลายเป็นคะแนน ส่วนว่าแต่ละคำตอบได้กี่คะแนน ไปตั้งต่อที่หน้า Rubric
                    </Typography>
                  </Box>
                  <Switch
                    checked={field.scoring.enabled}
                    disabled={field.is_read_only}
                    onChange={(_, enabled) => onUpdate(withScoring(field, enabled))}
                    slotProps={{ input: { 'data-testid': 'builder-field-scoring-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                  />
                </Stack>
              </Stack>
            </Box>
          )}

          {/* เงื่อนไขอยู่ท้ายสุด หลังตั้งค่าคำตอบและคะแนน */}
          <ConditionEditor field={field} fields={fields} onChange={(conditions) => onUpdate({ conditions })} />

          <Divider />
          {field.is_read_only && (
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: "right" }} data-testid="builder-field-read-only-note">
              คำถามอ่านอย่างเดียวไม่นำไปคิดคะแนนและไม่บังคับตอบ
            </Typography>
          )}
          <Stack
            direction="row"
            spacing={2}
            sx={{ justifyContent: "flex-end", flexWrap: "wrap", mt: "8px !important" }}
          >
            <FormControlLabel
              control={
                <Switch
                  checked={field.is_read_only}
                  // อ่านอย่างเดียว = ผู้ประเมินตอบไม่ได้ ระบบไม่นำไปคิดคะแนนและไม่บังคับตอบ จึงปิดสองอย่างนี้ไปด้วย
                  onChange={(_, checked) => onUpdate(checked ? { ...withScoring(field, false), is_read_only: true, is_required: false } : { is_read_only: false })}
                  slotProps={{ input: { 'data-testid': 'builder-field-read-only-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                />
              }
              label="อ่านอย่างเดียว"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={field.is_required}
                  disabled={field.is_read_only}
                  onChange={(_, checked) => onUpdate({ is_required: checked })}
                  slotProps={{ input: { 'data-testid': 'builder-field-required-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                />
              }
              label="จำเป็นต้องตอบ"
            />
          </Stack>
      </Stack>
      </Collapse>
    </Card>
  );
}
