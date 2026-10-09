"use client";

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
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { Box, Card, Checkbox, Chip, Collapse, Divider, FormControlLabel, IconButton, MenuItem, Paper, Stack, Switch, TextField, Tooltip, Typography } from "@mui/material";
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
      onClick={onSelect}
      sx={(theme) => ({
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        position: "relative",
        overflow: "visible",
        borderRadius: 2.5,
        borderColor: selected
          ? alpha(theme.palette.primary.main, 0.72)
          : "divider",
        boxShadow: selected
          ? `0 0 0 1px ${alpha(theme.palette.primary.main, 0.22)}, 0 14px 28px -22px ${alpha(theme.palette.primary.main, 0.7)}`
          : "none",
        bgcolor: "background.paper",
      })}
    >
      {selected && (
        <Box
          sx={{
            position: "absolute",
            left: -1,
            top: 12,
            bottom: 12,
            width: 4,
            borderRadius: "0 8px 8px 0",
            bgcolor: "primary.main",
          }}
        />
      )}
      <Stack
        direction="row"
        spacing={1.25}
        sx={{ alignItems: "center", p: 1.5 }}
      >
        <Box
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          aria-label="ลากเพื่อเรียงคำถาม"
          sx={{
            display: "flex",
            color: "text.disabled",
            cursor: "grab",
            touchAction: "none",
          }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <Box
          sx={{
            width: 36,
            height: 36,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 1.75,
            color,
            bgcolor: alpha(color, 0.1),
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
            {field.label || "คำถามไม่มีชื่อ"}
            {field.is_required && (
              <Box component="span" sx={{ ml: 0.5, color: "error.main" }}>
                *
              </Box>
            )}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {FIELD_TYPE_META[field.field_type].label}
          </Typography>
        </Box>
        {!!field.conditions?.length && <Chip size="small" color="info" variant="outlined" label={`${field.conditions.length} เงื่อนไข`} />}
        {field.scoring.enabled && (
          <Chip
            size="small"
            icon={<WorkspacePremiumOutlinedIcon />}
            label={`ให้คะแนน${field.scoring.weight !== undefined ? ` ${field.scoring.weight}%` : ""}`}
            color="warning"
            variant="outlined"
          />
        )}
        <Stack direction="row" spacing={0.25}>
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
              color="error"
              size="small"
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <ExpandMoreIcon
            sx={{
              ml: 0.25,
              color: "text.disabled",
              transform: selected ? "rotate(180deg)" : "none",
              transition: "transform .2s ease",
            }}
          />
        </Stack>
      </Stack>

      <Collapse in={selected} unmountOnExit>
        <Divider />
        <Stack
          spacing={2}
          sx={{ p: 2 }}
          onClick={(event) => event.stopPropagation()}
        >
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
              {field.options.map((option, index) => (
                <Stack
                  key={option.id}
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center" }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ width: 22, textAlign: "center" }}
                  >
                    {index + 1}
                  </Typography>
                  <TextField
                    size="small"
                    value={option.label}
                    placeholder={`ตัวเลือกที่ ${index + 1}`}
                    onChange={(event) =>
                      onUpdateOption(option.id, { label: event.target.value })
                    }
                    fullWidth
                  />
                  {field.scoring.enabled &&
                    field.scoring.scoring_type === "option" && (
                      <TextField
                        size="small"
                        type="number"
                        label="คะแนน"
                        value={option.score ?? ""}
                        placeholder="เช่น 5"
                        onChange={(event) =>
                          onUpdateOption(option.id, {
                            score:
                              event.target.value === ""
                                ? undefined
                                : Number(event.target.value),
                          })
                        }
                        sx={{ width: 112, flexShrink: 0 }}
                      />
                    )}
                  {field.field_type !== "yes_no" && (
                    <IconButton
                      color="error"
                      size="small"
                      onClick={() => onDeleteOption(option.id)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              ))}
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
            <Paper
              variant="outlined"
              sx={(theme) => ({
                p: 1.5,
                borderRadius: 2.5,
                borderColor: field.scoring.enabled
                  ? alpha(ACCENT.amber, 0.55)
                  : theme.palette.divider,
                bgcolor: field.scoring.enabled
                  ? alpha(ACCENT.amber, 0.045)
                  : "transparent",
              })}
            >
              <Stack spacing={1.5}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center" }}
                >
                  <Box
                    sx={{
                      display: "grid",
                      placeItems: "center",
                      width: 34,
                      height: 34,
                      borderRadius: 1.5,
                      color: ACCENT.amber,
                      bgcolor: alpha(ACCENT.amber, 0.12),
                    }}
                  >
                    <WorkspacePremiumOutlinedIcon fontSize="small" />
                  </Box>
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
            </Paper>
          )}

          <Divider />
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ justifyContent: "flex-end" }}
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
      </Collapse>
    </Card>
  );
}
