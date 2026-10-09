"use client";

import * as React from "react";
import Button from "@/components/common/Button";
import PaletteItem from "@/components/form-management/builder/PaletteItem";
import QuickTemplateCard from "@/components/form-management/builder/QuickTemplateCard";
import SortableSection from "@/components/form-management/builder/SortableSection";
import { hasDecimalOptionScore, sectionDndId } from "@/components/form-management/builder/builderFieldMeta";
import { EVALUATION_FIELD_TYPES, FIELD_TYPE_META, SCORING_QUESTION_PRESETS, SECTION_TEMPLATES, createField, createScoringField, createSection, createSectionsFromTemplate } from "@/components/form-management/builder/formBuilder";
import type { ScoringQuestionPresetId, SectionTemplateId } from "@/components/form-management/builder/formBuilder";
import type { BuilderFieldDraft, BuilderOptionDraft, BuilderSectionDraft, FormDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { Autocomplete, Box, Card, Checkbox, Chip, Divider, FormControlLabel, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { builderDraftStats } from "./builderDraftStats";
import type { FormBuilderLookups } from "@/redux/slices/formManagementSlice";
import type { FieldErrors } from "@/components/form-management/formValidation";

/**
 * The builder's editing surface: general-info fields, the question palette, the
 * ordered sections, and the drag-and-drop that ties them together.
 *
 * It owns no draft of its own — the page holds `draft` state and hands both it
 * and its setter down, so the add and edit pages each keep their own load/save
 * story while sharing one editor. Only selection and drag feedback are local.
 */
export default function FormBuilderCanvas({
  draft,
  setDraft,
  lookups,
  fieldSequenceRef,
  errors = {},
}: {
  draft: FormDraft;
  setDraft: React.Dispatch<React.SetStateAction<FormDraft>>;
  lookups: FormBuilderLookups;
  errors?: FieldErrors;
  /**
   * Counter behind generated `FIELD_n` codes. The page owns it because the edit
   * flow must seed it past the codes already in the loaded draft, otherwise a
   * newly added question would reuse an existing code.
   */
  fieldSequenceRef: React.RefObject<number>;
}) {
  const [selectedFieldId, setSelectedFieldId] = React.useState<string | null>(null);
  const [activeLabel, setActiveLabel] = React.useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );


  const setForm = <K extends keyof FormDraft>(key: K, value: FormDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const updateSection = (
    sectionId: string,
    changes: Partial<BuilderSectionDraft>,
  ) =>
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId ? { ...section, ...changes } : section,
      ),
    }));

  const updateField = (fieldId: string, changes: Partial<BuilderFieldDraft>) =>
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => ({
        ...section,
        fields: section.fields.map((field) =>
          field.id === fieldId ? { ...field, ...changes } : field,
        ),
      })),
    }));

  const addFieldToSection = (type: FormFieldType, sectionId?: string) => {
    fieldSequenceRef.current += 1;
    const field = createField(type, fieldSequenceRef.current);
    const targetId = sectionId ?? draft.sections.at(-1)?.id;
    if (!targetId) return;
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === targetId
          ? { ...section, fields: [...section.fields, field] }
          : section,
      ),
    }));
    setSelectedFieldId(field.id);
  };

  const addScoringFieldToSection = (presetId: ScoringQuestionPresetId) => {
    fieldSequenceRef.current += 1;
    const field = createScoringField(presetId, fieldSequenceRef.current);
    const targetId = draft.sections.at(-1)?.id;
    if (!targetId) return;
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === targetId
          ? { ...section, fields: [...section.fields, field] }
          : section,
      ),
    }));
    setSelectedFieldId(field.id);
  };

  const addSectionTemplate = (templateId: SectionTemplateId) => {
    const replaceInitialSection =
      draft.sections.length === 1 && draft.sections[0].fields.length === 0;
    const result = createSectionsFromTemplate(
      templateId,
      replaceInitialSection ? 1 : draft.sections.length + 1,
      fieldSequenceRef.current,
    );
    fieldSequenceRef.current = result.nextFieldSequence;
    setDraft((current) => ({
      ...current,
      sections: replaceInitialSection
        ? result.sections
        : [...current.sections, ...result.sections],
    }));
    setSelectedFieldId(result.sections[0]?.fields[0]?.id ?? null);
  };


  const deleteField = (fieldId: string) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => ({
        ...section,
        fields: section.fields.filter((field) => field.id !== fieldId),
      })),
    }));
    if (selectedFieldId === fieldId) setSelectedFieldId(null);
  };

  const duplicateField = (fieldId: string) => {
    fieldSequenceRef.current += 1;
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => {
        const index = section.fields.findIndex((field) => field.id === fieldId);
        if (index < 0) return section;
        const source = section.fields[index];
        const copy: BuilderFieldDraft = {
          ...source,
          id: globalThis.crypto.randomUUID(),
          field_code: `FIELD_${String(fieldSequenceRef.current).padStart(3, "0")}`,
          label: `${source.label} (สำเนา)`,
          options: source.options.map((item) => ({
            ...item,
            id: globalThis.crypto.randomUUID(),
          })),
        };
        const fields = [...section.fields];
        fields.splice(index + 1, 0, copy);
        return { ...section, fields };
      }),
    }));
  };

  const changeFieldType = (fieldId: string, type: FormFieldType) => {
    fieldSequenceRef.current += 1;
    const defaults = createField(type, fieldSequenceRef.current);
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => ({
        ...section,
        fields: section.fields.map((field) =>
          field.id === fieldId
            ? {
                ...defaults,
                id: field.id,
                field_code: field.field_code,
                label: field.label,
                description: field.description,
                conditions: field.conditions,
                is_required: field.is_required,
                is_read_only: field.is_read_only,
              }
            : field,
        ),
      })),
    }));
  };

  const addOption = (fieldId: string) => {
    const field = draft.sections
      .flatMap((section) => section.fields)
      .find((item) => item.id === fieldId);
    const index = field?.options.length ?? 0;
    const options = [
      ...(field?.options ?? []),
      {
        id: globalThis.crypto.randomUUID(),
        option_code: `OPTION_${index + 1}`,
        label: `ตัวเลือก ${index + 1}`,
        value: String(index + 1),
        score: field?.scoring.enabled ? index + 1 : undefined,
      },
    ];
    updateField(fieldId, {
      options,
      ...(field?.scoring.enabled && field.scoring.scoring_type === "option"
        ? {
            scoring: {
              ...field.scoring,
              can_use_decimal: hasDecimalOptionScore(options),
            },
          }
        : {}),
    });
  };

  const updateOption = (
    fieldId: string,
    optionId: string,
    changes: Partial<BuilderOptionDraft>,
  ) => {
    const field = draft.sections
      .flatMap((section) => section.fields)
      .find((item) => item.id === fieldId);
    if (!field) return;
    const options = field.options.map((item) =>
      item.id === optionId ? { ...item, ...changes } : item,
    );
    updateField(fieldId, {
      options,
      ...(field.scoring.enabled && field.scoring.scoring_type === "option"
        ? {
            scoring: {
              ...field.scoring,
              can_use_decimal: hasDecimalOptionScore(options),
            },
          }
        : {}),
    });
  };

  const deleteOption = (fieldId: string, optionId: string) => {
    const field = draft.sections
      .flatMap((section) => section.fields)
      .find((item) => item.id === fieldId);
    if (!field) return;
    const options = field.options.filter((item) => item.id !== optionId);
    updateField(fieldId, {
      options,
      ...(field.scoring.enabled && field.scoring.scoring_type === "option"
        ? {
            scoring: {
              ...field.scoring,
              can_use_decimal: hasDecimalOptionScore(options),
            },
          }
        : {}),
    });
  };

  const distributeScoringWeights = () => {
    setDraft((current) => {
      const scoredCount = current.sections.reduce(
        (sum, section) =>
          sum + section.fields.filter((field) => field.scoring.enabled).length,
        0,
      );
      if (!scoredCount) return current;

      const baseWeightInHundredths = Math.floor(10000 / scoredCount);
      let scoredIndex = 0;
      return {
        ...current,
        sections: current.sections.map((section) => ({
          ...section,
          fields: section.fields.map((field) => {
            if (!field.scoring.enabled) return field;
            const weightInHundredths =
              scoredIndex === scoredCount - 1
                ? 10000 - baseWeightInHundredths * (scoredCount - 1)
                : baseWeightInHundredths;
            scoredIndex += 1;
            return {
              ...field,
              scoring: { ...field.scoring, weight: weightInHundredths / 100 },
            };
          }),
        })),
      };
    });
  };


  const onDragStart = ({ active }: DragStartEvent) => {
    const data = active.data.current;
    if (data?.kind === "palette") {
      setActiveLabel(FIELD_TYPE_META[data.fieldType as FormFieldType].label);
    } else if (data?.kind === "field") {
      const field = draft.sections
        .flatMap((section) => section.fields)
        .find((item) => item.id === data.fieldId);
      setActiveLabel(field?.label ?? "คำถาม");
    } else {
      setActiveLabel("ส่วนของแบบฟอร์ม");
    }
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveLabel(null);
    if (!over) return;
    const activeData = active.data.current;
    const overData = over.data.current;
    if (!activeData || !overData) return;

    if (activeData.kind === "palette") {
      const targetSectionId =
        overData.kind === "section"
          ? String(overData.sectionId)
          : overData.kind === "field"
            ? draft.sections.find((section) =>
                section.fields.some((field) => field.id === overData.fieldId),
              )?.id
            : undefined;
      addFieldToSection(activeData.fieldType as FormFieldType, targetSectionId);
      return;
    }

    if (activeData.kind === "section" && overData.kind === "section") {
      const oldIndex = draft.sections.findIndex(
        (section) => section.id === activeData.sectionId,
      );
      const newIndex = draft.sections.findIndex(
        (section) => section.id === overData.sectionId,
      );
      if (oldIndex !== newIndex)
        setDraft((current) => ({
          ...current,
          sections: arrayMove(current.sections, oldIndex, newIndex),
        }));
      return;
    }

    if (activeData.kind !== "field") return;
    const sourceIndex = draft.sections.findIndex((section) =>
      section.fields.some((field) => field.id === activeData.fieldId),
    );
    const targetIndex =
      overData.kind === "section"
        ? draft.sections.findIndex(
            (section) => section.id === overData.sectionId,
          )
        : draft.sections.findIndex((section) =>
            section.fields.some((field) => field.id === overData.fieldId),
          );
    if (sourceIndex < 0 || targetIndex < 0) return;

    setDraft((current) => {
      const sections = current.sections.map((section) => ({
        ...section,
        fields: [...section.fields],
      }));
      const source = sections[sourceIndex];
      const fromIndex = source.fields.findIndex(
        (field) => field.id === activeData.fieldId,
      );
      if (sourceIndex === targetIndex && overData.kind === "field") {
        const toIndex = source.fields.findIndex(
          (field) => field.id === overData.fieldId,
        );
        source.fields = arrayMove(source.fields, fromIndex, toIndex);
        return { ...current, sections };
      }
      const [moved] = source.fields.splice(fromIndex, 1);
      const target = sections[targetIndex];
      const toIndex =
        overData.kind === "field"
          ? Math.max(
              0,
              target.fields.findIndex((field) => field.id === overData.fieldId),
            )
          : target.fields.length;
      target.fields.splice(toIndex, 0, moved);
      return { ...current, sections };
    });
  };


  const {
    fieldCount,
    scoredFieldCount,
    displayedScoringWeight,
    scoringWeightAccent,
    scoringWeightStatus,
    totalScoringWeight,
  } = builderDraftStats(draft);
  const metadataFieldTypes = lookups.metadata?.field_types ?? EVALUATION_FIELD_TYPES;
  const supportedTypes = EVALUATION_FIELD_TYPES.filter((type) =>
    metadataFieldTypes.includes(type),
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveLabel(null)}
    >
        <Card sx={(theme) => ({ ...softCard(theme), overflow: "hidden" })}>
          <Box
            sx={(theme) => ({
              height: 7,
              background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main}, ${ACCENT.cyan})`,
            })}
          />
          <Stack spacing={2} sx={{ p: { xs: 2, md: 3 } }}>
            <TextField
              label="ชื่อแบบฟอร์ม"
              value={draft.name}
              onChange={(event) => setForm("name", event.target.value)}
              placeholder="ชื่อที่ผู้ใช้งานจะเห็น"
              required
              error={Boolean(errors.name)}
              helperText={errors.name}
            />
            <TextField
              label="คำอธิบายและวัตถุประสงค์"
              value={draft.description}
              onChange={(event) => setForm("description", event.target.value)}
              placeholder="อธิบายวัตถุประสงค์และวิธีใช้แบบฟอร์ม"
              multiline
              minRows={2}
            />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
                gap: 2,
              }}
            >
              <TextField
                select
                label="หมวดหมู่"
                value={draft.form_category_id ?? ""}
                onChange={(event) =>
                  setForm("form_category_id", event.target.value || null)
                }
                slotProps={{
                  select: {
                    displayEmpty: true,
                    renderValue: (value) => {
                      const category = lookups.categories.find(
                        (item) => item.id === value,
                      );

                      return category ? (
                        category.name
                      ) : (
                        <Box component="span" sx={{ color: "text.disabled" }}>
                          เลือกหมวดหมู่ (ไม่บังคับ)
                        </Box>
                      );
                    },
                  },
                }}
              >
                <MenuItem value="">ไม่ระบุหมวดหมู่</MenuItem>
                {lookups.categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="หน่วยงานเจ้าของฟอร์ม"
                value={draft.department_id ?? ""}
                onChange={(event) =>
                  setForm("department_id", event.target.value || null)
                }
                slotProps={{
                  select: {
                    displayEmpty: true,
                    renderValue: (value) => {
                      const department = lookups.departments.find(
                        (item) => item.id === value,
                      );

                      return department ? (
                        `${department.code} — ${department.name}`
                      ) : (
                        <Box component="span" sx={{ color: "text.disabled" }}>
                          เลือกหน่วยงาน หรือใช้ฟอร์มส่วนกลาง
                        </Box>
                      );
                    },
                  },
                }}
              >
                <MenuItem value="">ฟอร์มส่วนกลาง</MenuItem>
                {lookups.departments.map((department) => (
                  <MenuItem key={department.id} value={department.id}>
                    {department.code} — {department.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="ชื่อฉบับ"
                value={draft.version_name}
                onChange={(event) =>
                  setForm("version_name", event.target.value)
                }
                placeholder="เช่น ฉบับเริ่มต้น หรือ ภาคเรียนที่ 1/2569"
                required
                error={Boolean(errors.version_name)}
                helperText={errors.version_name}
              />
            </Box>
            <TextField
              label="สรุปการเปลี่ยนแปลงของฉบับ"
              value={draft.version_description}
              onChange={(event) =>
                setForm("version_description", event.target.value)
              }
              placeholder="ระบุสิ่งที่เพิ่ม แก้ไข หรือแตกต่างจากฉบับก่อนหน้า (ไม่บังคับ)"
              multiline
              minRows={2}
            />
            <Autocomplete
              multiple
              options={lookups.tags}
              getOptionLabel={(option) => option.name}
              value={lookups.tags.filter((tag) =>
                draft.tag_ids.includes(tag.id),
              )}
              onChange={(_, selected) =>
                setForm(
                  "tag_ids",
                  selected.map((tag) => tag.id),
                )
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="แท็ก"
                  placeholder="เลือกแท็กเพื่อช่วยค้นหา"
                />
              )}
              renderValue={(value, getItemProps) =>
                value.map((option, index) => (
                  <Chip
                    label={option.name}
                    size="small"
                    {...getItemProps({ index })}
                    key={option.id}
                  />
                ))
              }
            />
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{
                alignItems: { sm: "center" },
                justifyContent: "space-between",
              }}
            >
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                <Chip
                  label={
                    draft.is_template ? "ประเภท: แม่แบบ" : "ประเภท: แบบฟอร์ม"
                  }
                  color={draft.is_template ? "secondary" : "primary"}
                  variant="outlined"
                />
                <Chip
                  label={`${draft.sections.length} ส่วน`}
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  label={`${fieldCount} คำถาม`}
                  color="secondary"
                  variant="outlined"
                />
                <Chip
                  icon={<WorkspacePremiumOutlinedIcon />}
                  label={`${scoredFieldCount} คำถามให้คะแนน`}
                  color="warning"
                  variant="outlined"
                />
              </Stack>
              <Stack direction="row" spacing={1.5}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={draft.is_private}
                      onChange={(_, checked) => setForm("is_private", checked)}
                    />
                  }
                  label="เฉพาะผู้เกี่ยวข้อง"
                />
              </Stack>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {draft.is_private
                ? "ผู้สร้าง สมาชิกในหน่วยงานเจ้าของ และผู้ดูแลระบบเท่านั้นที่เห็นและแก้ไขรายการนี้"
                : "ไม่ได้เลือกเฉพาะผู้เกี่ยวข้อง: ผู้ใช้ที่เข้าสู่ระบบสามารถค้นหาและดูได้ แต่การแก้ไขยังจำกัดเฉพาะผู้สร้าง หน่วยงานเจ้าของ และผู้ดูแลระบบ"}
            </Typography>
            {scoredFieldCount > 0 && (
              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  borderRadius: 2.5,
                  borderColor: alpha(scoringWeightAccent, 0.38),
                  bgcolor: alpha(scoringWeightAccent, 0.045),
                }}
              >
                <Stack spacing={1.25}>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.25}
                    sx={{ alignItems: { sm: "center" } }}
                  >
                    <Box
                      sx={{
                        minWidth: 64,
                        height: 46,
                        px: 1,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 2,
                        color: scoringWeightAccent,
                        bgcolor: alpha(scoringWeightAccent, 0.12),
                        fontSize: 15,
                        fontWeight: 500,
                      }}
                    >
                      {displayedScoringWeight}%
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        น้ำหนักคำถามให้คะแนน
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: scoringWeightAccent, fontWeight: 500 }}
                      >
                        {scoringWeightStatus}
                      </Typography>
                    </Box>
                    <Button
                      variant="soft"
                      color={scoringWeightAccent}
                      size="sm"
                      onClick={distributeScoringWeights}
                    >
                      เฉลี่ยให้ครบ 100%
                    </Button>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, Math.max(0, totalScoringWeight))}
                    sx={{
                      height: 7,
                      borderRadius: 99,
                      bgcolor: alpha(scoringWeightAccent, 0.13),
                      "& .MuiLinearProgress-bar": {
                        borderRadius: 99,
                        bgcolor: scoringWeightAccent,
                      },
                    }}
                  />
                </Stack>
              </Paper>
            )}
          </Stack>
        </Card>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 288px" },
            gap: 2.5,
            alignItems: "start",
          }}
        >
          <Stack spacing={2}>
            <SortableContext
              items={draft.sections.map((section) => sectionDndId(section.id))}
              strategy={verticalListSortingStrategy}
            >
              {draft.sections.map((section, index) => (
                <SortableSection
                  fields={draft.sections.flatMap((item) => item.fields)}
                  key={section.id}
                  section={section}
                  index={index}
                  canDelete={draft.sections.length > 1}
                  selectedFieldId={selectedFieldId}
                  onUpdate={(changes) => updateSection(section.id, changes)}
                  onDelete={() =>
                    setDraft((current) => ({
                      ...current,
                      sections: current.sections.filter(
                        (item) => item.id !== section.id,
                      ),
                    }))
                  }
                  onSelectField={setSelectedFieldId}
                  onUpdateField={updateField}
                  onTypeChange={changeFieldType}
                  onDuplicateField={duplicateField}
                  onDeleteField={deleteField}
                  onAddOption={addOption}
                  onUpdateOption={updateOption}
                  onDeleteOption={deleteOption}
                />
              ))}
            </SortableContext>
            <Button
              variant="outlined"
              color={ACCENT.violet}
              startIcon={AddIcon}
              onClick={() =>
                setForm("sections", [
                  ...draft.sections,
                  createSection(draft.sections.length + 1),
                ])
              }
              fullWidth
            >
              เพิ่มส่วนใหม่
            </Button>
          </Stack>

          <Paper
            sx={{
              position: { lg: "sticky" },
              top: { lg: 84 },
              p: 1.5,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
              boxShadow: "0 12px 34px -28px rgba(15,23,42,.55)",
            }}
          >
            <Stack spacing={1.5}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  เพิ่มคำถาม
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  เฉพาะรูปแบบคำตอบที่ใช้กับแบบประเมิน
                </Typography>
              </Box>
              <Stack spacing={0.75}>
                {supportedTypes.map((type) => (
                  <PaletteItem
                    key={type}
                    type={type}
                    onAdd={() => addFieldToSection(type)}
                  />
                ))}
              </Stack>
              <Divider />
              <Box>
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: "center" }}
                >
                  <AutoAwesomeOutlinedIcon
                    sx={{ color: ACCENT.violet, fontSize: 20 }}
                  />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    เทมเพลตพร้อมใช้
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  รูปแบบพื้นฐานที่ใช้บ่อย กดเพิ่มแล้วแก้ไขต่อได้ทันที
                </Typography>
              </Box>
              <Stack spacing={0.75}>
                <Typography variant="overline" color="text.secondary">
                  คำถามให้คะแนน
                </Typography>
                {SCORING_QUESTION_PRESETS.map((preset) => (
                  <QuickTemplateCard
                    key={preset.id}
                    label={preset.label}
                    description={preset.description}
                    onAdd={() => addScoringFieldToSection(preset.id)}
                  />
                ))}
                <Typography
                  variant="overline"
                  color="text.secondary"
                  sx={{ pt: 0.5 }}
                >
                  ชุดหัวข้อประเมิน
                </Typography>
                {SECTION_TEMPLATES.map((template) => (
                  <QuickTemplateCard
                    key={template.id}
                    label={template.label}
                    description={template.description}
                    onAdd={() => addSectionTemplate(template.id)}
                  />
                ))}
              </Stack>
            </Stack>
          </Paper>
        </Box>

      <DragOverlay>
        {activeLabel ? (
          <Paper
            sx={{
              px: 2,
              py: 1.25,
              borderRadius: 2,
              border: "1px solid",
              borderColor: "primary.main",
              boxShadow: 8,
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {activeLabel}
            </Typography>
          </Paper>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
