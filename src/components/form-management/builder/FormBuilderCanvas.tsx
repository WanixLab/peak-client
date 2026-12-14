"use client";

import * as React from "react";
import PaletteItem from "@/components/form-management/builder/PaletteItem";
import QuickTemplateCard from "@/components/form-management/builder/QuickTemplateCard";
import SortableSection from "@/components/form-management/builder/SortableSection";
import { FIELD_COLORS, FIELD_ICONS, SECTION_TEMPLATE_STYLE, hasDecimalOptionScore, paletteDndId, sectionDndId } from "@/components/form-management/builder/builderFieldMeta";
import { EVALUATION_FIELD_TYPES, FIELD_TYPE_META, SECTION_TEMPLATES, createField, createSection, createSectionsFromTemplate, duplicateSection, newUuid } from "@/components/form-management/builder/formBuilder";
import type { SectionTemplateId } from "@/components/form-management/builder/formBuilder";
import type { BuilderFieldDraft, BuilderOptionDraft, BuilderSectionDraft, FormDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import AddIcon from "@mui/icons-material/Add";
import WidgetsOutlinedIcon from "@mui/icons-material/WidgetsOutlined";
import AutoAwesomeMotionOutlinedIcon from "@mui/icons-material/AutoAwesomeMotionOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SectionHeader from "@/components/common/SectionHeader";
import { Autocomplete, Box, ButtonBase, Card, Chip, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { builderDraftStats } from "./builderDraftStats";
import type { FormBuilderLookups } from "@/redux/slices/formManagementSlice";
import type { FieldErrors } from "@/components/form-management/formValidation";
import SectionOutline, { sectionAnchorId } from "./SectionOutline";
/** กว้างพอวางสารบัญส่วนด้านซ้าย — วัดจากพื้นที่จริงของหน้า ไม่ใช่ขนาดจอ เพราะเมนูหลักเปิดหรือย่อได้ */
const OUTLINE_FITS = "@container builder (min-width: 920px)";
/** ระยะตรึงใต้แถบขั้นตอน — ใช้ค่าเดียวกับคลังคำถามด้านขวา ให้ขอบบนสองฝั่งเท่ากัน */
const BUILDER_STICKY_TOP = "calc(var(--builder-guide-bottom, 72px) + 16px)";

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
  focusFieldId,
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
  /** Opens and scrolls to this question once it is in the draft (e.g. from the readiness list). */
  focusFieldId?: string | null;
}) {
  const [selectedFieldId, setSelectedFieldId] = React.useState<string | null>(null);
  const focusedRef = React.useRef<string | null>(null);
  const hasFocusField = Boolean(focusFieldId && draft.sections.some((section) => section.fields.some((field) => field.id === focusFieldId)));
  React.useEffect(() => {
    if (!focusFieldId || !hasFocusField || focusedRef.current === focusFieldId) return;
    focusedRef.current = focusFieldId;
    setSelectedFieldId(focusFieldId);
    requestAnimationFrame(() => {
      document.querySelector(`[data-field-id="${CSS.escape(focusFieldId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [focusFieldId, hasFocusField]);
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

  const copySection = (index: number) => {
    const result = duplicateSection(draft.sections[index], index, fieldSequenceRef.current);
    fieldSequenceRef.current = result.nextFieldSequence;
    setDraft((current) => {
      const sections = [...current.sections];
      sections.splice(index + 1, 0, result.section);
      return { ...current, sections };
    });
    // รอให้กล่องยืนยันปิดสนิทก่อน (ระหว่างปิดหน้ายังล็อกการเลื่อน) แล้วเลื่อนไปให้เห็นว่าสำเนาอยู่ตรงไหน
    window.setTimeout(() => {
      document.getElementById(sectionAnchorId(result.section.id))?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 400);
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
          id: newUuid(),
          field_code: `FIELD_${String(fieldSequenceRef.current).padStart(3, "0")}`,
          label: `${source.label} (สำเนา)`,
          options: source.options.map((item) => ({
            ...item,
            id: newUuid(),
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
        id: newUuid(),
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


  const { fieldCount, scoredFieldCount } = builderDraftStats(draft);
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
        <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
          <Stack spacing={2.25} sx={{ p: { xs: 2, md: 3 } }}>
            {/* หัวข้อโซนแบบหน้าเพิ่ม/แก้ไขข้อมูลอื่น (academic-data): ไอคอน หัวข้อ คำอธิบาย แล้วแบ่งหัวข้อย่อย */}
            <SectionHeader
              icon={DescriptionOutlinedIcon}
              title="ข้อมูลทั่วไป"
              description="ชื่อ รายละเอียด และการจัดหมวดหมู่ที่ผู้ใช้งานจะเห็น"
              action={
                <Stack direction="row" useFlexGap sx={{ columnGap: 2, rowGap: 0.25, flexWrap: "wrap", color: "text.secondary", "& > *": { whiteSpace: "nowrap" } }}>
                  <Typography variant="body2">{draft.is_template ? "แม่แบบ" : "แบบฟอร์ม"}</Typography>
                  <Typography variant="body2">{draft.sections.length} ส่วน</Typography>
                  <Typography variant="body2">{fieldCount} คำถาม</Typography>
                  {scoredFieldCount > 0 && (
                    <Typography variant="body2" sx={{ color: ACCENT.amber }}>{scoredFieldCount} ให้คะแนน</Typography>
                  )}
                </Stack>
              }
            />

            <SectionHeader level={2} title="ชื่อและคำอธิบาย" />
            <TextField
              label="ชื่อแบบฟอร์ม"
              value={draft.name}
              onChange={(event) => setForm("name", event.target.value)}
              placeholder="ชื่อที่ผู้ใช้งานจะเห็น"
              slotProps={{ htmlInput: { 'data-testid': 'builder-form-name-input' } }}
              required
              error={Boolean(errors.name)}
              helperText={errors.name}
            />
            <TextField
              label="คำอธิบายและวัตถุประสงค์"
              value={draft.description}
              onChange={(event) => setForm("description", event.target.value)}
              placeholder="อธิบายวัตถุประสงค์และวิธีใช้แบบฟอร์ม"
              slotProps={{ htmlInput: { 'data-testid': 'builder-form-description-input' } }}
              multiline
              minRows={2}
            />

            <SectionHeader level={2} title="หมวดหมู่และการค้นหา" description="ช่วยให้ค้นหาและจัดกลุ่มแบบฟอร์มได้ง่าย" />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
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
                    SelectDisplayProps: { 'data-testid': 'builder-form-category-select' } as React.HTMLAttributes<HTMLDivElement>,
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
                    SelectDisplayProps: { 'data-testid': 'builder-form-department-select' } as React.HTMLAttributes<HTMLDivElement>,
                    renderValue: (value) => {
                      const department = lookups.departments.find(
                        (item) => item.id === value,
                      );

                      return department ? (
                        `${department.code} — ${department.name}`
                      ) : (
                        "ฟอร์มส่วนกลาง"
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
            </Box>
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
                  slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-testid': 'builder-form-tags-input' } }}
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

            <SectionHeader level={2} title="ฉบับของแบบฟอร์ม" description="ชื่อและสรุปการเปลี่ยนแปลงของฉบับนี้" />
            <TextField
              label="ชื่อฉบับ"
              value={draft.version_name}
              onChange={(event) =>
                setForm("version_name", event.target.value)
              }
              placeholder="เช่น ฉบับเริ่มต้น หรือ ภาคเรียนที่ 1/2569"
              slotProps={{ htmlInput: { 'data-testid': 'builder-form-version-name-input' } }}
              required
              error={Boolean(errors.version_name)}
              helperText={errors.version_name}
            />
            <TextField
              label="สรุปการเปลี่ยนแปลงของฉบับ"
              value={draft.version_description}
              onChange={(event) =>
                setForm("version_description", event.target.value)
              }
              placeholder="ระบุสิ่งที่เพิ่ม แก้ไข หรือแตกต่างจากฉบับก่อนหน้า (ไม่บังคับ)"
              slotProps={{ htmlInput: { 'data-testid': 'builder-form-version-description-input' } }}
              multiline
              minRows={2}
            />

            <SectionHeader level={2} title="การมองเห็น" />
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", pt: 0.5 }}>
              <Switch
                checked={draft.is_private}
                onChange={(_, checked) => setForm("is_private", checked)}
                slotProps={{ input: { "aria-label": "เฉพาะผู้เกี่ยวข้อง", 'data-testid': 'builder-form-private-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                sx={{ mt: -0.5 }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  เฉพาะผู้เกี่ยวข้อง
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: "block", lineHeight: 1.6 }}>
                  {draft.is_private
                    ? "ผู้สร้าง สมาชิกในหน่วยงานเจ้าของ และผู้ดูแลระบบเท่านั้นที่เห็นและแก้ไขรายการนี้"
                    : "ผู้ใช้ที่เข้าสู่ระบบค้นหาและดูได้ แต่การแก้ไขยังจำกัดเฉพาะผู้สร้าง หน่วยงานเจ้าของ และผู้ดูแลระบบ"}
                </Typography>
              </Box>
            </Stack>
            {scoredFieldCount > 0 && (
              <Box sx={{ pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  เลือกให้คะแนน {scoredFieldCount} ข้อ
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: "block", lineHeight: 1.6 }}>
                  คะแนนเต็ม น้ำหนัก และคะแนนของแต่ละตัวเลือก ตั้งได้ที่หน้า Rubric หลังบันทึกฉบับร่าง
                </Typography>
              </Box>
            )}
          </Stack>
        </Card>

        <Box sx={{ containerType: "inline-size", containerName: "builder" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 280px" },
            [OUTLINE_FITS]: { gridTemplateColumns: "clamp(190px, 17cqi, 240px) minmax(0, 1fr) clamp(230px, 21cqi, 280px)" },
            gap: 2.5,
            alignItems: "start",
          }}
        >
          {/* สารบัญส่วน (จอใหญ่): ดูจำนวนส่วน/คำถาม กดเลื่อนไปที่ส่วน และเลื่อนลำดับขึ้นลง */}
          <Box sx={{ display: "none", [OUTLINE_FITS]: { display: "block" }, position: "sticky", top: BUILDER_STICKY_TOP, zIndex: 1 }}>
            <SectionOutline
              sections={draft.sections}
              activeSectionId={draft.sections.find((section) => section.fields.some((field) => field.id === selectedFieldId))?.id ?? null}
              onMove={(from, to) => setDraft((current) => ({ ...current, sections: arrayMove(current.sections, from, to) }))}
            />
          </Box>
          <Stack spacing={2} sx={{ minWidth: 0 }}>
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
                  onDuplicate={() => copySection(index)}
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
            <ButtonBase
              data-testid="builder-section-add-button"
              onClick={() =>
                setForm("sections", [
                  ...draft.sections,
                  createSection(draft.sections.length + 1),
                ])
              }
              sx={{
                width: "100%",
                py: 1.5,
                gap: 0.75,
                borderRadius: 1.5,
                border: "1px dashed",
                borderColor: "divider",
                color: "text.secondary",
                fontSize: 14,
                fontWeight: 500,
                transition: "border-color .15s ease, color .15s ease, background-color .15s ease",
                "&:hover": { borderColor: "primary.main", color: "primary.main", bgcolor: "action.hover" },
              }}
            >
              <AddIcon fontSize="small" />
              เพิ่มส่วนใหม่
            </ButtonBase>
          </Stack>

          <Stack
            spacing={2}
            sx={{
              position: { lg: "sticky" },
              top: { lg: "calc(var(--builder-guide-bottom, 72px) + 16px)" },
              zIndex: 1,
              // สูงไม่เกินพื้นที่ใต้แถบขั้นตอน ถ้ายาวกว่าให้เลื่อนในกล่องเอง จะได้เห็นครบทุกรายการ
              maxHeight: { lg: "calc(100vh - var(--builder-guide-bottom, 72px) - 32px)" },
              overflowY: { lg: "auto" },
              pr: { lg: 0.5 },
              scrollbarWidth: "thin",
            }}
          >
            <Paper variant="outlined" sx={{ p: 1, borderRadius: 1.5 }}>
              <Box sx={{ px: 1, pt: 1, pb: 1.5 }}>
                <SectionHeader icon={WidgetsOutlinedIcon} color={ACCENT.blue} title="คลังคำถาม" description="กดหรือลากไปวางในส่วนที่ต้องการ" />
              </Box>
              {/* Same list, same order as the "ชนิดคำตอบ" menu on each card. */}
              <Stack spacing={0.25}>
                {supportedTypes.map((type) => (
                  <PaletteItem
                    key={type}
                    dndId={paletteDndId(type)}
                    data={{ fieldType: type }}
                    icon={FIELD_ICONS[type]}
                    color={FIELD_COLORS[type]}
                    label={FIELD_TYPE_META[type].label}
                    description={FIELD_TYPE_META[type].hint}
                    onAdd={() => addFieldToSection(type)}
                    testId={`builder-palette-${type}`}
                  />
                ))}
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 1, borderRadius: 1.5 }}>
              <Box sx={{ px: 1, pt: 1, pb: 1.5 }}>
                <SectionHeader icon={AutoAwesomeMotionOutlinedIcon} color={ACCENT.amber} title="ชุดหัวข้อประเมิน" description="เพิ่มส่วนพร้อมคำถามสำเร็จรูป" />
              </Box>
              {SECTION_TEMPLATES.map((template) => (
                <QuickTemplateCard
                  key={template.id}
                  label={template.label}
                  description={template.description}
                  icon={SECTION_TEMPLATE_STYLE[template.id].icon}
                  color={SECTION_TEMPLATE_STYLE[template.id].color}
                  onAdd={() => addSectionTemplate(template.id)}
                  testId={`builder-section-template-${template.id}-button`}
                />
              ))}
            </Paper>
          </Stack>
        </Box>
        </Box>

      <DragOverlay>
        {activeLabel ? (
          <Paper
            sx={{
              px: 2,
              py: 1.25,
              borderRadius: 1.25,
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
