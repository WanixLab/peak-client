"use client";

import SortableOptions from "./SortableOptions";
import ConditionEditor from "./ConditionEditor";
import Button from "@/components/common/Button";
import { EVALUATION_FIELD_TYPES, FIELD_TYPE_META, isOptionField } from "@/components/form-management/builder/formBuilder";
import type { BuilderFieldDraft, BuilderOptionDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { Box, Card, Checkbox, Collapse, Divider, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { FIELD_COLORS, FIELD_ICONS, fieldDndId, hasDecimalOptionScore } from "./builderFieldMeta";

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
  const selectableFieldTypes = EVALUATION_FIELD_TYPES.includes(field.field_type)
    ? EVALUATION_FIELD_TYPES
    : [field.field_type, ...EVALUATION_FIELD_TYPES];

  return (
    <Card
      ref={setNodeRef}
      variant="outlined"
      onClick={onSelect}
      sx={(theme) => ({
        transform: CSS.Transform.toString(transform),
        transition: `${transition ?? ""}, border-color .15s ease, box-shadow .15s ease`,
        opacity: isDragging ? 0.45 : 1,
        borderRadius: 2.5,
        borderColor: selected ? alpha(theme.palette.primary.main, 0.6) : "divider",
        boxShadow: selected ? `0 0 0 3px ${alpha(theme.palette.primary.main, 0.08)}` : "none",
        bgcolor: "background.paper",
      })}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", pl: 1, pr: 1, pt: 1, pb: 0.5 }}
      >
        <Box
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          aria-label="ลากเพื่อเรียงคำถาม"
          sx={{ display: "flex", p: 0.5, borderRadius: 1, color: "text.disabled", cursor: "grab", touchAction: "none", "&:hover": { bgcolor: "action.hover" } }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <Icon sx={{ fontSize: 18, color }} />
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
          {FIELD_TYPE_META[field.field_type].label}
        </Typography>
        <Stack direction="row" spacing={1.5} sx={{ flex: 1, minWidth: 0, alignItems: "center", flexWrap: "wrap", pl: 1 }}>
          {field.is_required && (
            <Typography variant="caption" sx={{ color: "error.main" }}>จำเป็น</Typography>
          )}
          {field.scoring.enabled && (
            <Typography variant="caption" sx={{ color: ACCENT.amber, fontWeight: 500 }}>
              ให้คะแนน{field.scoring.weight !== undefined ? ` ${field.scoring.weight}%` : ""}
            </Typography>
          )}
          {!!field.conditions?.length && (
            <Typography variant="caption" sx={{ color: "info.main" }}>{field.conditions.length} เงื่อนไข</Typography>
          )}
        </Stack>
        <Tooltip title="ทำสำเนา">
          <IconButton
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              onDuplicate();
            }}
          >
            <ContentCopyOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="ลบคำถาม">
          <IconButton
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            sx={{ "&:hover": { color: "error.main" } }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack spacing={2} sx={{ px: 2, pt: 1, pb: 1.5 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 220px" },
              gap: 1.5,
            }}
          >
            <TextField
              label="ข้อความคำถาม"
              value={field.label}
              onChange={(event) => onUpdate({ label: event.target.value })}
              placeholder="พิมพ์คำถามที่ต้องการประเมิน"
              fullWidth
              required
            />
            <TextField
              select
              label="ชนิดคำตอบ"
              value={field.field_type}
              onChange={(event) =>
                onTypeChange(event.target.value as FormFieldType)
              }
              fullWidth
            >
              {selectableFieldTypes.map((type) => (
                <MenuItem key={type} value={type}>
                  {FIELD_TYPE_META[type].label}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <ConditionEditor field={field} fields={fields} onChange={(conditions) => onUpdate({ conditions })} />
          <TextField
            label="คำอธิบายเพิ่มเติม"
            value={field.description}
            onChange={(event) => onUpdate({ description: event.target.value })}
            placeholder="อธิบายรายละเอียดหรือแนวทางการตอบ (ไม่บังคับ)"
            fullWidth
          />

          {!isOptionField(field.field_type) &&
            field.field_type !== "date" &&
            field.field_type !== "datetime" && (
              <TextField
                label="ข้อความตัวอย่างในช่องกรอก"
                value={field.placeholder}
                onChange={(event) =>
                  onUpdate({ placeholder: event.target.value })
                }
                placeholder="เช่น ระบุความคิดเห็นหรือหลักฐานประกอบ"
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
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ maxWidth: 260 }}
            />
          )}

          {field.field_type === "number" && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                type="number"
                label="ค่าต่ำสุด"
                value={field.min_value ?? ""}
                placeholder="เช่น 0"
                onChange={(event) =>
                  onUpdate({
                    min_value: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  })
                }
              />
              <TextField
                type="number"
                label="ค่าสูงสุด"
                value={field.max_value ?? ""}
                placeholder="เช่น 100"
                onChange={(event) =>
                  onUpdate({
                    max_value: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  })
                }
              />
            </Stack>
          )}

          {isOptionField(field.field_type) && (
            <Stack spacing={1}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                ตัวเลือกคำตอบ
              </Typography>
              <SortableOptions
                options={field.options}
                scored={field.scoring.enabled && field.scoring.scoring_type === "option"}
                fixed={field.field_type === "yes_no"}
                onReorder={(options) => onUpdate({ options })}
                onUpdate={onUpdateOption}
                onDelete={onDeleteOption}
              />
              {field.field_type !== "yes_no" && (
                <Button
                  variant="ghost"
                  color={ACCENT.violet}
                  startIcon={AddIcon}
                  size="sm"
                  onClick={onAddOption}
                >
                  เพิ่มตัวเลือก
                </Button>
              )}
            </Stack>
          )}

          {(isOptionField(field.field_type) ||
            field.field_type === "number") && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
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
                      ใช้คำถามนี้คำนวณคะแนน
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      กำหนดคะแนนและน้ำหนักสำหรับคำนวณผลประเมิน
                    </Typography>
                  </Box>
                  <Switch
                    checked={field.scoring.enabled}
                    onChange={(_, enabled) =>
                      onUpdate({
                        scoring: {
                          ...field.scoring,
                          enabled,
                          scoring_type:
                            field.field_type === "number"
                              ? "numeric"
                              : "option",
                          min_score:
                            field.field_type === "number"
                              ? field.min_value
                              : (field.scoring.min_score ?? 1),
                          max_score:
                            field.field_type === "number"
                              ? field.max_value
                              : (field.scoring.max_score ??
                                field.options.length),
                          can_use_decimal:
                            field.field_type === "number"
                              ? field.scoring.can_use_decimal
                              : hasDecimalOptionScore(field.options),
                        },
                        options:
                          enabled && isOptionField(field.field_type)
                            ? field.options.map((option, index) => ({
                                ...option,
                                score: option.score ?? index + 1,
                              }))
                            : field.options,
                      })
                    }
                  />
                </Stack>
                <Collapse in={field.scoring.enabled} unmountOnExit>
                  <Stack spacing={1.5}>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr 1fr",
                          md: "repeat(3, minmax(0, 1fr))",
                        },
                        gap: 1.25,
                      }}
                    >
                      <TextField
                        size="small"
                        type="number"
                        label="คะแนนต่ำสุด"
                        value={field.scoring.min_score ?? ""}
                        placeholder="เช่น 1"
                        onChange={(event) =>
                          onUpdate({
                            scoring: {
                              ...field.scoring,
                              min_score:
                                event.target.value === ""
                                  ? undefined
                                  : Number(event.target.value),
                            },
                          })
                        }
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="คะแนนสูงสุด"
                        value={field.scoring.max_score ?? ""}
                        placeholder="เช่น 5"
                        onChange={(event) =>
                          onUpdate({
                            scoring: {
                              ...field.scoring,
                              max_score:
                                event.target.value === ""
                                  ? undefined
                                  : Number(event.target.value),
                            },
                          })
                        }
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="น้ำหนัก (%)"
                        value={field.scoring.weight ?? ""}
                        placeholder="เช่น 20"
                        onChange={(event) =>
                          onUpdate({
                            scoring: {
                              ...field.scoring,
                              weight:
                                event.target.value === ""
                                  ? undefined
                                  : Number(event.target.value),
                            },
                          })
                        }
                        slotProps={{ htmlInput: { min: 0, max: 100 } }}
                      />
                    </Box>
                    {field.field_type === "number" && (
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={field.scoring.can_use_decimal}
                            onChange={(_, checked) =>
                              onUpdate({
                                scoring: {
                                  ...field.scoring,
                                  can_use_decimal: checked,
                                },
                              })
                            }
                          />
                        }
                        label="อนุญาตคะแนนทศนิยม"
                      />
                    )}
                  </Stack>
                </Collapse>
              </Stack>
            </Box>
          )}

          <Divider />
          <Stack
            direction="row"
            spacing={2}
            sx={{ justifyContent: "flex-end", flexWrap: "wrap", mt: "8px !important" }}
          >
            <FormControlLabel
              control={
                <Switch
                  checked={field.is_read_only}
                  onChange={(_, checked) => onUpdate({ is_read_only: checked })}
                />
              }
              label="อ่านอย่างเดียว"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={field.is_required}
                  onChange={(_, checked) => onUpdate({ is_required: checked })}
                />
              }
              label="จำเป็นต้องตอบ"
            />
          </Stack>
      </Stack>
    </Card>
  );
}
