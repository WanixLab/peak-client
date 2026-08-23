'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Card,
  Checkbox,
  Chip,
  Collapse,
  Divider,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AddIcon from '@mui/icons-material/Add';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import NumbersOutlinedIcon from '@mui/icons-material/NumbersOutlined';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import ShortTextIcon from '@mui/icons-material/ShortText';
import SubjectIcon from '@mui/icons-material/Subject';
import ToggleOnOutlinedIcon from '@mui/icons-material/ToggleOnOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import type {
  BuilderFieldDraft,
  BuilderOptionDraft,
  BuilderSectionDraft,
  FormDraft,
  FormDto,
  FormFieldType,
  FormVersionDetailDto,
} from '@/models';
import { ARCHIVED_STATUS_CODE, DRAFT_STATUS_CODE } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  clearCreatedForm,
  createFormWithSchema,
  fetchFormBuilderLookups,
  selectFormBuilderLookups,
  selectFormBuilderLookupsStatus,
  selectFormManagementError,
  selectFormSaving,
  updateFormWithSchema,
} from '@/redux/slices/formManagementSlice';
import { getForm, getFormVersion } from '@/services/formManagementService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import FormPreviewDrawer from './FormPreviewDrawer';
import { versionToDraft } from './formDraftAdapter';
import {
  EVALUATION_FIELD_TYPES,
  FIELD_TYPE_META,
  SCORING_QUESTION_PRESETS,
  SECTION_TEMPLATES,
  createField,
  createScoringField,
  createSection,
  createSectionsFromTemplate,
  emptyFormDraft,
  isOptionField,
  type ScoringQuestionPresetId,
  type SectionTemplateId,
  validateDraft,
} from './formBuilder';

const FIELD_ICONS = {
  text: ShortTextIcon,
  textarea: SubjectIcon,
  number: NumbersOutlinedIcon,
  date: CalendarMonthOutlinedIcon,
  datetime: ScheduleOutlinedIcon,
  radio: RadioButtonCheckedIcon,
  checkbox: CheckBoxOutlinedIcon,
  dropdown: FormatListBulletedIcon,
  yes_no: ToggleOnOutlinedIcon,
} satisfies Record<FormFieldType, typeof ShortTextIcon>;

const FIELD_COLORS: Record<FormFieldType, string> = {
  text: ACCENT.blue,
  textarea: ACCENT.blue,
  number: ACCENT.cyan,
  date: ACCENT.teal,
  datetime: ACCENT.teal,
  radio: ACCENT.violet,
  checkbox: ACCENT.violet,
  dropdown: ACCENT.indigo,
  yes_no: ACCENT.green,
};

const sectionDndId = (id: string) => `section:${id}`;
const fieldDndId = (id: string) => `field:${id}`;
const paletteDndId = (type: FormFieldType) => `palette:${type}`;
const hasDecimalOptionScore = (options: BuilderOptionDraft[]) =>
  options.some((item) => typeof item.score === 'number' && !Number.isInteger(item.score));

function PaletteItem({ type, onAdd }: { type: FormFieldType; onAdd: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: paletteDndId(type),
    data: { kind: 'palette', fieldType: type },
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
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        p: 1,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        cursor: 'grab',
        touchAction: 'none',
        transition: 'border-color .18s ease, box-shadow .18s ease, transform .18s ease',
        '&:hover': {
          borderColor: alpha(color, 0.7),
          boxShadow: `0 6px 18px ${alpha(color, 0.12)}`,
        },
        '&:active': { cursor: 'grabbing' },
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          display: 'grid',
          placeItems: 'center',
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
          sx={{ ml: 'auto', color }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

function QuickTemplateCard({
  label,
  description,
  onAdd,
}: {
  label: string;
  description: string;
  onAdd: () => void;
}) {
  return (
    <Paper
      component="button"
      type="button"
      onClick={onAdd}
      variant="outlined"
      sx={(theme) => ({
        width: '100%',
        p: 1.1,
        borderRadius: 2,
        borderColor: theme.palette.divider,
        bgcolor: 'background.paper',
        color: 'text.primary',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'border-color .18s ease, background-color .18s ease',
        '&:hover': {
          borderColor: alpha(ACCENT.violet, 0.65),
          bgcolor: alpha(ACCENT.violet, 0.075),
        },
      })}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{label}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, lineHeight: 1.45 }}>
            {description}
          </Typography>
        </Box>
        <AddIcon sx={{ flexShrink: 0, fontSize: 19, color: 'text.secondary' }} />
      </Stack>
    </Paper>
  );
}

interface SortableFieldProps {
  field: BuilderFieldDraft;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (changes: Partial<BuilderFieldDraft>) => void;
  onTypeChange: (type: FormFieldType) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddOption: () => void;
  onUpdateOption: (optionId: string, changes: Partial<BuilderOptionDraft>) => void;
  onDeleteOption: (optionId: string) => void;
}

function SortableField({
  field,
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: fieldDndId(field.id),
    data: { kind: 'field', fieldId: field.id },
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
        position: 'relative',
        overflow: 'visible',
        borderRadius: 2.5,
        borderColor: selected ? alpha(theme.palette.primary.main, 0.72) : 'divider',
        boxShadow: selected
          ? `0 0 0 1px ${alpha(theme.palette.primary.main, 0.22)}, 0 14px 28px -22px ${alpha(theme.palette.primary.main, 0.7)}`
          : 'none',
        bgcolor: 'background.paper',
      })}
    >
      {selected && (
        <Box
          sx={{
            position: 'absolute',
            left: -1,
            top: 12,
            bottom: 12,
            width: 4,
            borderRadius: '0 8px 8px 0',
            bgcolor: 'primary.main',
          }}
        />
      )}
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.5 }}>
        <Box
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          aria-label="ลากเพื่อเรียงคำถาม"
          sx={{ display: 'flex', color: 'text.disabled', cursor: 'grab', touchAction: 'none' }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <Box
          sx={{
            width: 36,
            height: 36,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            borderRadius: 1.75,
            color,
            bgcolor: alpha(color, 0.1),
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
            {field.label || 'คำถามไม่มีชื่อ'}
            {field.is_required && <Box component="span" sx={{ ml: 0.5, color: 'error.main' }}>*</Box>}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {FIELD_TYPE_META[field.field_type].label}
          </Typography>
        </Box>
        {field.scoring.enabled && (
          <Chip
            size="small"
            icon={<WorkspacePremiumOutlinedIcon />}
            label={`ให้คะแนน${field.scoring.weight !== undefined ? ` ${field.scoring.weight}%` : ''}`}
            color="warning"
            variant="outlined"
          />
        )}
        <Stack direction="row" spacing={0.25}>
          <Tooltip title="ทำสำเนา">
            <IconButton size="small" onClick={(event) => { event.stopPropagation(); onDuplicate(); }}>
              <ContentCopyOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="ลบคำถาม">
            <IconButton color="error" size="small" onClick={(event) => { event.stopPropagation(); onDelete(); }}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <ExpandMoreIcon
            sx={{
              ml: 0.25,
              color: 'text.disabled',
              transform: selected ? 'rotate(180deg)' : 'none',
              transition: 'transform .2s ease',
            }}
          />
        </Stack>
      </Stack>

      <Collapse in={selected} unmountOnExit>
        <Divider />
        <Stack spacing={2} sx={{ p: 2 }} onClick={(event) => event.stopPropagation()}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 220px' }, gap: 1.5 }}>
            <TextField
              label="ข้อความคำถาม"
              value={field.label}
              onChange={(event) => onUpdate({ label: event.target.value })}
              fullWidth
              required
            />
            <TextField
              select
              label="ชนิดคำตอบ"
              value={field.field_type}
              onChange={(event) => onTypeChange(event.target.value as FormFieldType)}
              fullWidth
            >
              {selectableFieldTypes.map((type) => (
                <MenuItem key={type} value={type}>{FIELD_TYPE_META[type].label}</MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField
            label="คำอธิบายเพิ่มเติม"
            value={field.description}
            onChange={(event) => onUpdate({ description: event.target.value })}
            fullWidth
          />

          {!isOptionField(field.field_type) && field.field_type !== 'date' && field.field_type !== 'datetime' && (
            <TextField
              label="ข้อความตัวอย่างในช่องกรอก"
              value={field.placeholder}
              onChange={(event) => onUpdate({ placeholder: event.target.value })}
              fullWidth
            />
          )}

          {(field.field_type === 'text' || field.field_type === 'textarea') && (
            <TextField
              type="number"
              label="จำนวนตัวอักษรสูงสุด"
              value={field.max_length ?? ''}
              onChange={(event) =>
                onUpdate({ max_length: event.target.value ? Number(event.target.value) : undefined })
              }
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ maxWidth: 260 }}
            />
          )}

          {field.field_type === 'number' && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                type="number"
                label="ค่าต่ำสุด"
                value={field.min_value ?? ''}
                onChange={(event) =>
                  onUpdate({ min_value: event.target.value ? Number(event.target.value) : undefined })
                }
              />
              <TextField
                type="number"
                label="ค่าสูงสุด"
                value={field.max_value ?? ''}
                onChange={(event) =>
                  onUpdate({ max_value: event.target.value ? Number(event.target.value) : undefined })
                }
              />
            </Stack>
          )}

          {isOptionField(field.field_type) && (
            <Stack spacing={1}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>ตัวเลือกคำตอบ</Typography>
              {field.options.map((option, index) => (
                <Stack key={option.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 22, textAlign: 'center' }}>
                    {index + 1}
                  </Typography>
                  <TextField
                    size="small"
                    value={option.label}
                    onChange={(event) =>
                      onUpdateOption(option.id, { label: event.target.value })
                    }
                    fullWidth
                  />
                  {field.scoring.enabled && field.scoring.scoring_type === 'option' && (
                    <TextField
                      size="small"
                      type="number"
                      label="คะแนน"
                      value={option.score ?? ''}
                      onChange={(event) => onUpdateOption(option.id, {
                        score: event.target.value === '' ? undefined : Number(event.target.value),
                      })}
                      sx={{ width: 112, flexShrink: 0 }}
                    />
                  )}
                  {field.field_type !== 'yes_no' && (
                    <IconButton color="error" size="small" onClick={() => onDeleteOption(option.id)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              ))}
              {field.field_type !== 'yes_no' && (
                <Button variant="ghost" color={ACCENT.violet} startIcon={AddIcon} size="sm" onClick={onAddOption}>
                  เพิ่มตัวเลือก
                </Button>
              )}
            </Stack>
          )}

          {(isOptionField(field.field_type) || field.field_type === 'number') && (
            <Paper
              variant="outlined"
              sx={(theme) => ({
                p: 1.5,
                borderRadius: 2.5,
                borderColor: field.scoring.enabled
                  ? alpha(ACCENT.amber, 0.55)
                  : theme.palette.divider,
                bgcolor: field.scoring.enabled ? alpha(ACCENT.amber, 0.045) : 'transparent',
              })}
            >
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 1.5, color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.12) }}>
                    <WorkspacePremiumOutlinedIcon fontSize="small" />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>ใช้คำถามนี้คำนวณคะแนน</Typography>
                    <Typography variant="caption" color="text.secondary">กำหนดคะแนนและน้ำหนักสำหรับคำนวณผลประเมิน</Typography>
                  </Box>
                  <Switch
                    checked={field.scoring.enabled}
                    onChange={(_, enabled) => onUpdate({
                      scoring: {
                        ...field.scoring,
                        enabled,
                        scoring_type: field.field_type === 'number' ? 'numeric' : 'option',
                        min_score: field.field_type === 'number' ? field.min_value : (field.scoring.min_score ?? 1),
                        max_score: field.field_type === 'number' ? field.max_value : (field.scoring.max_score ?? field.options.length),
                        can_use_decimal: field.field_type === 'number'
                          ? field.scoring.can_use_decimal
                          : hasDecimalOptionScore(field.options),
                      },
                      options: enabled && isOptionField(field.field_type)
                        ? field.options.map((option, index) => ({ ...option, score: option.score ?? index + 1 }))
                        : field.options,
                    })}
                  />
                </Stack>
                <Collapse in={field.scoring.enabled} unmountOnExit>
                  <Stack spacing={1.5}>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.25 }}>
                      <TextField
                        size="small"
                        type="number"
                        label="คะแนนต่ำสุด"
                        value={field.scoring.min_score ?? ''}
                        onChange={(event) => onUpdate({ scoring: { ...field.scoring, min_score: event.target.value === '' ? undefined : Number(event.target.value) } })}
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="คะแนนสูงสุด"
                        value={field.scoring.max_score ?? ''}
                        onChange={(event) => onUpdate({ scoring: { ...field.scoring, max_score: event.target.value === '' ? undefined : Number(event.target.value) } })}
                      />
                      <TextField
                        size="small"
                        type="number"
                        label="น้ำหนัก (%)"
                        value={field.scoring.weight ?? ''}
                        onChange={(event) => onUpdate({ scoring: { ...field.scoring, weight: event.target.value === '' ? undefined : Number(event.target.value) } })}
                        slotProps={{ htmlInput: { min: 0, max: 100 } }}
                      />
                    </Box>
                    {field.field_type === 'number' && (
                      <FormControlLabel
                        control={<Checkbox checked={field.scoring.can_use_decimal} onChange={(_, checked) => onUpdate({ scoring: { ...field.scoring, can_use_decimal: checked } })} />}
                        label="อนุญาตคะแนนทศนิยม"
                      />
                    )}
                  </Stack>
                </Collapse>
              </Stack>
            </Paper>
          )}

          <Divider />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'flex-end' }}>
            <FormControlLabel
              control={<Switch checked={field.is_read_only} onChange={(_, checked) => onUpdate({ is_read_only: checked })} />}
              label="อ่านอย่างเดียว"
            />
            <FormControlLabel
              control={<Switch checked={field.is_required} onChange={(_, checked) => onUpdate({ is_required: checked })} />}
              label="จำเป็นต้องตอบ"
            />
          </Stack>
        </Stack>
      </Collapse>
    </Card>
  );
}

interface SortableSectionProps {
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
  onUpdateOption: (fieldId: string, optionId: string, changes: Partial<BuilderOptionDraft>) => void;
  onDeleteOption: (fieldId: string, optionId: string) => void;
}

function SortableSection(props: SortableSectionProps) {
  const { section, index } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sectionDndId(section.id),
    data: { kind: 'section', sectionId: section.id },
  });
  return (
    <Paper
      ref={setNodeRef}
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        overflow: 'hidden',
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: '0 12px 38px -30px rgba(15,23,42,.5)',
      }}
    >
      <Box sx={{ height: 5, bgcolor: index === 0 ? 'primary.main' : alpha(ACCENT.violet, 0.55) }} />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', p: 2 }}>
        <Box
          {...attributes}
          {...listeners}
          aria-label="ลากเพื่อเรียงส่วน"
          sx={{ mt: 1.25, display: 'flex', color: 'text.disabled', cursor: 'grab', touchAction: 'none' }}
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
            slotProps={{ htmlInput: { style: { fontSize: 20, fontWeight: 600 } } }}
          />
          <TextField
            variant="standard"
            value={section.description}
            onChange={(event) => props.onUpdate({ description: event.target.value })}
            placeholder="คำอธิบายหรือคำแนะนำของส่วนนี้ (ไม่บังคับ)"
            fullWidth
            sx={{ mt: 0.5 }}
          />
        </Box>
        <Tooltip title="ลบส่วน">
          <span>
            <IconButton color="error" onClick={props.onDelete} disabled={!props.canDelete}>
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
              key={field.id}
              field={field}
              selected={props.selectedFieldId === field.id}
              onSelect={() => props.onSelectField(field.id)}
              onUpdate={(changes) => props.onUpdateField(field.id, changes)}
              onTypeChange={(type) => props.onTypeChange(field.id, type)}
              onDuplicate={() => props.onDuplicateField(field.id)}
              onDelete={() => props.onDeleteField(field.id)}
              onAddOption={() => props.onAddOption(field.id)}
              onUpdateOption={(optionId, changes) => props.onUpdateOption(field.id, optionId, changes)}
              onDeleteOption={(optionId) => props.onDeleteOption(field.id, optionId)}
            />
          ))}
        </SortableContext>
        {!section.fields.length && (
          <Box
            sx={(theme) => ({
              minHeight: 108,
              display: 'grid',
              placeItems: 'center',
              border: '1.5px dashed',
              borderColor: alpha(theme.palette.primary.main, 0.32),
              borderRadius: 2.5,
              bgcolor: alpha(theme.palette.primary.main, 0.025),
              color: 'text.secondary',
              textAlign: 'center',
              px: 2,
            })}
          >
            <Box>
              <ViewAgendaOutlinedIcon sx={{ color: 'primary.main', mb: 0.5 }} />
              <Typography variant="body2" sx={{ fontWeight: 500 }}>ลากชนิดคำถามมาวางในส่วนนี้</Typography>
              <Typography variant="caption">หรือกดชนิดคำถามด้านขวาเพื่อเพิ่มอย่างรวดเร็ว</Typography>
            </Box>
          </Box>
        )}
      </Stack>
    </Paper>
  );
}

export default function FormCreateBuilder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canManage, isViewOnly } = usePagePermission();
  const editFormId = searchParams.get('formId');
  const requestedVersionId = searchParams.get('versionId');
  const createAsTemplate = !editFormId && searchParams.get('type') === 'template';
  const dispatch = useAppDispatch();
  const lookups = useAppSelector(selectFormBuilderLookups);
  const lookupsStatus = useAppSelector(selectFormBuilderLookupsStatus);
  const saving = useAppSelector(selectFormSaving);
  const loadError = useAppSelector(selectFormManagementError);
  const [draft, setDraft] = React.useState<FormDraft>(() => ({
    ...emptyFormDraft(),
    is_template: createAsTemplate,
    version_name: createAsTemplate ? 'แม่แบบ v1' : 'ฉบับร่างครั้งที่ 1',
  }));
  const [selectedFieldId, setSelectedFieldId] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [previewSession, setPreviewSession] = React.useState(0);
  const [hasPreviewed, setHasPreviewed] = React.useState(false);
  const [guideOpen, setGuideOpen] = React.useState(true);
  const [activeLabel, setActiveLabel] = React.useState<string | null>(null);
  const [editSource, setEditSource] = React.useState<{ form: FormDto; version: FormVersionDetailDto } | null>(null);
  const [editLoading, setEditLoading] = React.useState(Boolean(editFormId));
  const [editLoadError, setEditLoadError] = React.useState<string | null>(null);
  const [baselineSignature, setBaselineSignature] = React.useState(() => JSON.stringify(draft));
  const fieldSequence = React.useRef(0);
  const allowNavigationRef = React.useRef(false);
  const isEditMode = Boolean(editFormId);
  const draftSignature = JSON.stringify(draft);
  const hasUnsavedChanges = draftSignature !== baselineSignature;

  const confirmExit = React.useCallback(async () => {
    if (!hasUnsavedChanges || allowNavigationRef.current) return true;
    return alert.confirm(
      'ออกจากหน้าสร้างแบบฟอร์ม?',
      'ข้อมูลที่แก้ไขและยังไม่ได้บันทึกจะหายไป',
      {
        icon: 'warning',
        confirmText: 'ออกโดยไม่บันทึก',
        cancelText: 'อยู่หน้านี้ต่อ',
      },
    );
  }, [hasUnsavedChanges]);

  const navigateAway = React.useCallback(async (href: string) => {
    if (!(await confirmExit())) return;
    allowNavigationRef.current = true;
    router.push(href);
  }, [confirmExit, router]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  React.useEffect(() => {
    if (lookupsStatus === 'idle') void dispatch(fetchFormBuilderLookups());
    return () => { dispatch(clearCreatedForm()); };
  }, [dispatch, lookupsStatus]);

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowNavigationRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasUnsavedChanges]);

  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const interceptInternalLink = (event: MouseEvent) => {
      if (
        allowNavigationRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      void navigateAway(`${destination.pathname}${destination.search}${destination.hash}`);
    };
    document.addEventListener('click', interceptInternalLink, true);
    return () => document.removeEventListener('click', interceptInternalLink, true);
  }, [hasUnsavedChanges, navigateAway]);

  React.useEffect(() => {
    if (!editFormId) return;
    let cancelled = false;
    void (async () => {
      try {
        const form = await getForm(editFormId);
        if (form.can_manage !== true) {
          throw new Error('คุณมีสิทธิ์ดูรายการนี้ แต่ไม่มีสิทธิ์แก้ไข');
        }
        if (form.statuses.code === ARCHIVED_STATUS_CODE) {
          throw new Error('รายการนี้ถูกเก็บถาวรแล้ว กรุณานำกลับมาใช้งานก่อนแก้ไข');
        }
        const versionSummary = requestedVersionId
          ? form.versions.find((item) => item.id === requestedVersionId)
          : form.versions.find((item) => !item.published_at);
        if (!versionSummary) throw new Error('ไม่พบฉบับร่างสำหรับแก้ไข');
        if (versionSummary.published_at) {
          throw new Error(
            `v${versionSummary.version_no} เผยแพร่แล้วและไม่สามารถแก้ไข schema เดิมได้`,
          );
        }
        const version = await getFormVersion(versionSummary.id);
        if (version.form_id !== form.id) {
          throw new Error('Version ที่เลือกไม่ได้อยู่ในแบบฟอร์มนี้');
        }
        if (cancelled) return;
        const loadedDraft = versionToDraft(form, version);
        const maxSequence = loadedDraft.sections
          .flatMap((section) => section.fields)
          .reduce((maximum, field) => {
            const sequence = Number(field.field_code.match(/FIELD_(\d+)/)?.[1] ?? 0);
            return Math.max(maximum, sequence);
          }, 0);
        fieldSequence.current = Math.max(maxSequence, loadedDraft.sections.flatMap((section) => section.fields).length);
        setBaselineSignature(JSON.stringify(loadedDraft));
        setDraft(loadedDraft);
        setEditSource({ form, version });
      } catch (error) {
        if (!cancelled) setEditLoadError(error instanceof Error ? error.message : 'โหลดแบบฟอร์มสำหรับแก้ไขไม่สำเร็จ');
      } finally {
        if (!cancelled) setEditLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editFormId, requestedVersionId]);

  const setForm = <K extends keyof FormDraft>(key: K, value: FormDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const updateSection = (sectionId: string, changes: Partial<BuilderSectionDraft>) =>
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
    fieldSequence.current += 1;
    const field = createField(type, fieldSequence.current);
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
    fieldSequence.current += 1;
    const field = createScoringField(presetId, fieldSequence.current);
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
    const replaceInitialSection = draft.sections.length === 1 && draft.sections[0].fields.length === 0;
    const result = createSectionsFromTemplate(
      templateId,
      replaceInitialSection ? 1 : draft.sections.length + 1,
      fieldSequence.current,
    );
    fieldSequence.current = result.nextFieldSequence;
    setDraft((current) => ({
      ...current,
      sections: replaceInitialSection
        ? result.sections
        : [...current.sections, ...result.sections],
    }));
    setSelectedFieldId(result.sections[0]?.fields[0]?.id ?? null);
  };

  const openPreview = () => {
    setPreviewSession((current) => current + 1);
    setHasPreviewed(true);
    setPreviewOpen(true);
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
    fieldSequence.current += 1;
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => {
        const index = section.fields.findIndex((field) => field.id === fieldId);
        if (index < 0) return section;
        const source = section.fields[index];
        const copy: BuilderFieldDraft = {
          ...source,
          id: globalThis.crypto.randomUUID(),
          field_code: `FIELD_${String(fieldSequence.current).padStart(3, '0')}`,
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
    fieldSequence.current += 1;
    const defaults = createField(type, fieldSequence.current);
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
                is_required: field.is_required,
                is_read_only: field.is_read_only,
              }
            : field,
        ),
      })),
    }));
  };

  const addOption = (fieldId: string) => {
    const field = draft.sections.flatMap((section) => section.fields).find((item) => item.id === fieldId);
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
      ...(field?.scoring.enabled && field.scoring.scoring_type === 'option'
        ? { scoring: { ...field.scoring, can_use_decimal: hasDecimalOptionScore(options) } }
        : {}),
    });
  };

  const updateOption = (
    fieldId: string,
    optionId: string,
    changes: Partial<BuilderOptionDraft>,
  ) => {
    const field = draft.sections.flatMap((section) => section.fields).find((item) => item.id === fieldId);
    if (!field) return;
    const options = field.options.map((item) =>
      item.id === optionId ? { ...item, ...changes } : item,
    );
    updateField(fieldId, {
      options,
      ...(field.scoring.enabled && field.scoring.scoring_type === 'option'
        ? { scoring: { ...field.scoring, can_use_decimal: hasDecimalOptionScore(options) } }
        : {}),
    });
  };

  const deleteOption = (fieldId: string, optionId: string) => {
    const field = draft.sections.flatMap((section) => section.fields).find((item) => item.id === fieldId);
    if (!field) return;
    const options = field.options.filter((item) => item.id !== optionId);
    updateField(fieldId, {
      options,
      ...(field.scoring.enabled && field.scoring.scoring_type === 'option'
        ? { scoring: { ...field.scoring, can_use_decimal: hasDecimalOptionScore(options) } }
        : {}),
    });
  };

  const distributeScoringWeights = () => {
    setDraft((current) => {
      const scoredCount = current.sections.reduce(
        (sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length,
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
            const weightInHundredths = scoredIndex === scoredCount - 1
              ? 10000 - (baseWeightInHundredths * (scoredCount - 1))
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
    if (data?.kind === 'palette') {
      setActiveLabel(FIELD_TYPE_META[data.fieldType as FormFieldType].label);
    } else if (data?.kind === 'field') {
      const field = draft.sections.flatMap((section) => section.fields).find((item) => item.id === data.fieldId);
      setActiveLabel(field?.label ?? 'คำถาม');
    } else {
      setActiveLabel('ส่วนของแบบฟอร์ม');
    }
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveLabel(null);
    if (!over) return;
    const activeData = active.data.current;
    const overData = over.data.current;
    if (!activeData || !overData) return;

    if (activeData.kind === 'palette') {
      const targetSectionId =
        overData.kind === 'section'
          ? String(overData.sectionId)
          : overData.kind === 'field'
            ? draft.sections.find((section) => section.fields.some((field) => field.id === overData.fieldId))?.id
            : undefined;
      addFieldToSection(activeData.fieldType as FormFieldType, targetSectionId);
      return;
    }

    if (activeData.kind === 'section' && overData.kind === 'section') {
      const oldIndex = draft.sections.findIndex((section) => section.id === activeData.sectionId);
      const newIndex = draft.sections.findIndex((section) => section.id === overData.sectionId);
      if (oldIndex !== newIndex) setDraft((current) => ({ ...current, sections: arrayMove(current.sections, oldIndex, newIndex) }));
      return;
    }

    if (activeData.kind !== 'field') return;
    const sourceIndex = draft.sections.findIndex((section) =>
      section.fields.some((field) => field.id === activeData.fieldId),
    );
    const targetIndex =
      overData.kind === 'section'
        ? draft.sections.findIndex((section) => section.id === overData.sectionId)
        : draft.sections.findIndex((section) =>
            section.fields.some((field) => field.id === overData.fieldId),
          );
    if (sourceIndex < 0 || targetIndex < 0) return;

    setDraft((current) => {
      const sections = current.sections.map((section) => ({ ...section, fields: [...section.fields] }));
      const source = sections[sourceIndex];
      const fromIndex = source.fields.findIndex((field) => field.id === activeData.fieldId);
      if (sourceIndex === targetIndex && overData.kind === 'field') {
        const toIndex = source.fields.findIndex((field) => field.id === overData.fieldId);
        source.fields = arrayMove(source.fields, fromIndex, toIndex);
        return { ...current, sections };
      }
      const [moved] = source.fields.splice(fromIndex, 1);
      const target = sections[targetIndex];
      const toIndex = overData.kind === 'field'
        ? Math.max(0, target.fields.findIndex((field) => field.id === overData.fieldId))
        : target.fields.length;
      target.fields.splice(toIndex, 0, moved);
      return { ...current, sections };
    });
  };

  const save = async () => {
    const errors = validateDraft(draft);
    if (errors.length) {
      await alert.warning('ข้อมูลยังไม่พร้อมบันทึก', errors.slice(0, 5).join('\n'));
      return;
    }
    const draftStatus = lookups.statuses.find((status) => status.code === DRAFT_STATUS_CODE);
    if (!isEditMode && !draftStatus) {
      await alert.error('บันทึกไม่ได้', 'ไม่พบสถานะ DRAFT ในระบบ กรุณาตรวจสอบ master statuses');
      return;
    }
    if (isEditMode && !editSource) {
      await alert.error('บันทึกไม่ได้', 'ยังโหลดข้อมูลฉบับร่างสำหรับแก้ไขไม่สำเร็จ');
      return;
    }
    const confirmed = await alert.confirm(
      isEditMode ? 'บันทึกการแก้ไข?' : `สร้าง${draft.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'}นี้?`,
      `ระบบจะ${isEditMode ? 'อัปเดต' : 'สร้าง'} “${draft.name.trim()}” พร้อม ${draft.sections.length} ส่วนและ ${draft.sections.flatMap((section) => section.fields).length} คำถาม`,
      { confirmText: isEditMode ? 'บันทึกการแก้ไข' : `สร้าง${draft.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'}`, cancelText: 'ตรวจสอบอีกครั้ง', icon: 'success' },
    );
    if (!confirmed) return;
    try {
      const result = isEditMode && editSource
        ? await dispatch(updateFormWithSchema({ form_id: editSource.form.id, version_id: editSource.version.id, draft })).unwrap()
        : await dispatch(
            createFormWithSchema({
              form_status_id: draftStatus!.id,
              version_status_id: draftStatus!.id,
              draft,
            }),
          ).unwrap();
      await alert.success(
        isEditMode ? 'บันทึกการแก้ไขสำเร็จ' : `สร้าง${draft.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'}สำเร็จ`,
        `บันทึก ${result.section_count} ส่วน ${result.field_count} คำถามเป็นฉบับร่างแล้ว`,
      );
      setBaselineSignature(JSON.stringify(draft));
      allowNavigationRef.current = true;
      router.push(isEditMode && editFormId
        ? `/form-management/forms/${editFormId}`
        : draft.is_template
          ? '/form-management/templates'
          : '/form-management/forms');
    } catch (error) {
      await alert.error(isEditMode ? 'แก้ไขแบบฟอร์มไม่สำเร็จ' : 'สร้างแบบฟอร์มไม่สำเร็จ', String(error));
    }
  };

  const fieldCount = draft.sections.reduce((sum, section) => sum + section.fields.length, 0);
  const scoredFieldCount = draft.sections.reduce(
    (sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length,
    0,
  );
  const totalScoringWeight = draft.sections.reduce(
    (sectionSum, section) => sectionSum + section.fields.reduce(
      (fieldSum, field) => fieldSum + (field.scoring.enabled ? (field.scoring.weight ?? 0) : 0),
      0,
    ),
    0,
  );
  const displayedScoringWeight = Number(totalScoringWeight.toFixed(2));
  const remainingScoringWeight = Number(Math.abs(100 - totalScoringWeight).toFixed(2));
  const scoringWeightComplete = Math.abs(totalScoringWeight - 100) <= 0.001;
  const scoringWeightAccent = totalScoringWeight > 100.001
    ? ACCENT.red
    : scoringWeightComplete
      ? ACCENT.green
      : ACCENT.amber;
  const scoringWeightStatus = totalScoringWeight > 100.001
    ? `เกินมา ${remainingScoringWeight}% กรุณาลดน้ำหนักก่อนบันทึก`
    : scoringWeightComplete
      ? 'ครบ 100% พร้อมใช้คำนวณผลประเมิน'
      : `ยังขาด ${remainingScoringWeight}% ต้องกำหนดให้ครบก่อนบันทึก`;
  const metadataFieldTypes = lookups.metadata?.field_types ?? EVALUATION_FIELD_TYPES;
  const supportedTypes = EVALUATION_FIELD_TYPES.filter((type) => metadataFieldTypes.includes(type));
  const generalInfoReady = Boolean(draft.name.trim() && draft.version_name.trim());
  const scoringSetupReady = fieldCount > 0 && (scoredFieldCount === 0 || scoringWeightComplete);
  const workflowSteps = [
    {
      title: 'กรอกข้อมูลทั่วไป',
      description: 'ตั้งชื่อ วัตถุประสงค์ เจ้าของฟอร์ม การมองเห็น และชื่อฉบับ',
      done: generalInfoReady,
    },
    {
      title: 'สร้าง Section และคำถาม',
      description: 'ใช้แม่แบบหรือเพิ่มคำถามเอง แล้วลากเพื่อจัดลำดับตามที่ผู้ประเมินจะเห็น',
      done: fieldCount > 0,
    },
    {
      title: 'ตั้งคะแนนและน้ำหนัก',
      description: 'ทำเฉพาะคำถามที่ใช้คำนวณคะแนน หากเปิดใช้คะแนน น้ำหนักรวมต้องครบ 100%',
      done: scoringSetupReady,
    },
    {
      title: 'ตรวจตัวอย่างแบบฟอร์ม',
      description: 'ตรวจข้อความ ตัวเลือก การบังคับกรอก คะแนน และหน้าตาที่ผู้ประเมินจะเห็น',
      done: hasPreviewed,
    },
    {
      title: 'บันทึกฉบับร่าง',
      description: 'บันทึกไว้แก้ไขต่อได้ ระบบจะยังไม่นำฉบับร่างไปใช้กับงานประเมิน',
      done: false,
    },
    {
      title: 'ตรวจและเผยแพร่',
      description: 'หลังบันทึก ให้ตรวจรายละเอียด ตั้ง Rubric เฉพาะเมื่อจำเป็น แล้วเผยแพร่ Version',
      done: false,
    },
  ];
  const activeWorkflowStep = Math.max(0, workflowSteps.findIndex((step) => !step.done));

  if (!canManage || isViewOnly) {
    return (
      <Stack spacing={2.5}>
        <PageHeader
          title={isEditMode ? 'แก้ไขแบบฟอร์ม' : 'สร้างแบบฟอร์ม'}
          description="หน้านี้ใช้สำหรับสร้างและแก้ไขโครงสร้างแบบฟอร์ม"
        />
        <Alert severity="warning" action={<Button variant="ghost" color={ACCENT.amber} onClick={() => router.replace('/form-management/forms')}>กลับหน้ารายการ</Button>}>
          บัญชีของคุณมีสิทธิ์ดูข้อมูลเท่านั้น จึงไม่สามารถสร้างหรือแก้ไขแบบฟอร์มได้
        </Alert>
      </Stack>
    );
  }

  if (lookupsStatus === 'loading' || lookupsStatus === 'idle' || editLoading) {
    return <PageLoadingOverlay title={isEditMode ? 'กำลังโหลดแบบฟอร์ม' : `กำลังเตรียมหน้าสร้าง${createAsTemplate ? 'แม่แบบ' : 'แบบฟอร์ม'}`} description="กำลังโหลดประเภทฟอร์ม หน่วยงาน แท็ก สถานะ และ schema จากระบบ" />;
  }

  if (lookupsStatus === 'failed' || editLoadError) {
    return (
      <Stack spacing={2}>
        <PageHeader title={isEditMode ? 'แก้ไขแบบฟอร์ม' : `สร้าง${createAsTemplate ? 'แม่แบบ' : 'แบบฟอร์ม'}`} description="ออกแบบโครงสร้างคำถามและบันทึกเป็นฉบับร่าง" />
        <Alert severity="error" action={!editLoadError ? <Button variant="ghost" color={ACCENT.red} onClick={() => dispatch(fetchFormBuilderLookups())}>ลองใหม่</Button> : undefined}>
          {editLoadError ?? loadError ?? 'โหลดข้อมูลสำหรับสร้างฟอร์มไม่สำเร็จ'}
        </Alert>
      </Stack>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveLabel(null)}
    >
      <PageLoadingOverlay
        open={saving}
        title={isEditMode ? 'กำลังบันทึกการแก้ไข' : `กำลังสร้าง${draft.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'}`}
        description="ระบบกำลังบันทึกส่วน คำถาม ตัวเลือก และการตั้งค่าคะแนน กรุณารอสักครู่"
      />
      <Stack spacing={2.5}>
        <PageHeader
          title={isEditMode ? 'แก้ไขแบบฟอร์ม' : `สร้าง${draft.is_template ? 'แม่แบบ' : 'แบบฟอร์ม'}`}
          description={isEditMode && editSource
            ? `กำลังแก้ไข v${editSource.version.version_no} · ฉบับร่างที่ยังไม่เผยแพร่`
            : draft.is_template
              ? 'ออกแบบโครงสร้างมาตรฐานสำหรับนำไปสร้างแบบฟอร์มใหม่ โดยไม่กระทบแม่แบบต้นฉบับ'
              : 'สร้างฉบับร่าง ลากเพื่อจัดลำดับคำถาม และทดลองกรอกก่อนบันทึก'}
          actions={
            <>
              <Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} onClick={() => void navigateAway(isEditMode && editFormId ? `/form-management/forms/${editFormId}` : draft.is_template ? '/form-management/templates' : '/form-management/forms')} disabled={saving}>กลับหน้ารายการ</Button>
              <Button variant="outlined" color="#ffffff" startIcon={VisibilityOutlinedIcon} onClick={openPreview} disabled={!fieldCount}>ตัวอย่างแบบฟอร์ม</Button>
              <Button variant="solid" color={ACCENT.green} startIcon={SaveOutlinedIcon} onClick={save} loading={saving}>{isEditMode ? 'บันทึกการแก้ไข' : draft.is_template ? 'บันทึกแม่แบบฉบับร่าง' : 'บันทึกฉบับร่าง'}</Button>
            </>
          }
        />

        <Card sx={(theme) => ({ ...softCard(theme), overflow: 'hidden' })}>
          <Box sx={{ height: 4, bgcolor: ACCENT.blue }} />
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: { xs: 2, md: 2.5 }, py: 2 }}>
            <Avatar sx={{ width: 38, height: 38, bgcolor: alpha(ACCENT.blue, 0.11), color: ACCENT.blue }}>
              <FormatListBulletedIcon fontSize="small" />
            </Avatar>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>ขั้นตอนสร้างแบบฟอร์มและนำไปใช้</Typography>
              <Typography variant="body2" color="text.secondary">ทำตามลำดับนี้เพื่อให้ Form Version พร้อมตรวจสอบและเผยแพร่</Typography>
            </Box>
            <Chip
              size="small"
              label={`ขั้นตอนปัจจุบัน ${activeWorkflowStep + 1} จาก ${workflowSteps.length}`}
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, bgcolor: alpha(ACCENT.blue, 0.09), color: ACCENT.blue, fontWeight: 500 }}
            />
            <IconButton aria-label={guideOpen ? 'ซ่อนคำแนะนำ' : 'แสดงคำแนะนำ'} onClick={() => setGuideOpen((current) => !current)}>
              <ExpandMoreIcon sx={{ transform: guideOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
            </IconButton>
          </Stack>
          <Collapse in={guideOpen}>
            <Divider />
            <Stack spacing={2} sx={{ p: { xs: 2, md: 2.5 }, pt: 2 }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' }, gap: 1.25 }}>
                {workflowSteps.map((step, index) => {
                  const current = index === activeWorkflowStep;
                  const color = step.done ? ACCENT.green : current ? ACCENT.blue : ACCENT.slate;
                  return (
                    <Box
                      key={step.title}
                      sx={{
                        display: 'flex',
                        gap: 1.25,
                        p: 1.5,
                        borderRadius: 2.25,
                        border: '1px solid',
                        borderColor: alpha(color, current ? 0.38 : 0.18),
                        bgcolor: alpha(color, current ? 0.065 : 0.025),
                      }}
                    >
                      <Avatar sx={{ width: 32, height: 32, bgcolor: alpha(color, 0.13), color, fontSize: 13, fontWeight: 600 }}>
                        {step.done ? <CheckBoxOutlinedIcon sx={{ fontSize: 18 }} /> : index + 1}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" sx={{ alignItems: 'center', gap: 0.6, flexWrap: 'wrap' }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{step.title}</Typography>
                          {current && <Chip label="ทำขั้นตอนนี้" size="small" sx={{ height: 20, bgcolor: alpha(color, 0.1), color, fontSize: 10 }} />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35, lineHeight: 1.55 }}>{step.description}</Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>

              <Alert severity="info">
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>สิ่งที่ควรรู้ก่อนบันทึก</Typography>
                <Typography variant="caption" component="div" sx={{ lineHeight: 1.7 }}>
                  รหัสคำถามระบบสร้างให้เอง ไม่ต้องกรอก · ช่องความคิดเห็นไม่ต้องเปิดใช้คะแนน · ถ้ามีคำถามให้คะแนน น้ำหนักต้องรวม 100% · Rubric เป็นตัวเลือก ใช้เมื่ออยากเปลี่ยนสูตร กำหนดคะแนนผ่าน หรือให้ผู้ประเมินเลือกระดับเกณฑ์
                </Typography>
              </Alert>

              <Box sx={{ p: 1.75, borderRadius: 2.25, bgcolor: alpha(ACCENT.violet, 0.055), border: '1px solid', borderColor: alpha(ACCENT.violet, 0.16) }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: ACCENT.violet }}>หลังจากบันทึกฉบับร่างแล้วต้องทำอะไรต่อ</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, lineHeight: 1.7 }}>
                  1. เปิดหน้ารายละเอียดเพื่อตรวจข้อมูลและ Preview อีกครั้ง&nbsp; 2. ถ้าต้องการสูตรหรือเกณฑ์พิเศษ ให้ไปตั้งค่า Rubric&nbsp; 3. ตรวจความพร้อมและเผยแพร่ Version&nbsp; 4. Version ที่เผยแพร่แล้วจะแก้โครงสร้างเดิมไม่ได้ หากต้องแก้ให้สร้าง Version ใหม่&nbsp; 5. เมื่อเผยแพร่แล้วจึงพร้อมนำไปเชื่อมกับ Assign
                </Typography>
              </Box>
            </Stack>
          </Collapse>
        </Card>

        <Card sx={(theme) => ({ ...softCard(theme), overflow: 'hidden' })}>
          <Box sx={(theme) => ({ height: 7, background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main}, ${ACCENT.cyan})` })} />
          <Stack spacing={2} sx={{ p: { xs: 2, md: 3 } }}>
            <TextField label="ชื่อแบบฟอร์ม" value={draft.name} onChange={(event) => setForm('name', event.target.value)} placeholder="ชื่อที่ผู้ใช้งานจะเห็น" required />
            <TextField label="คำอธิบายและวัตถุประสงค์" value={draft.description} onChange={(event) => setForm('description', event.target.value)} multiline minRows={2} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <TextField select label="หมวดหมู่" value={draft.form_category_id ?? ''} onChange={(event) => setForm('form_category_id', event.target.value || null)}>
                <MenuItem value="">ไม่ระบุหมวดหมู่</MenuItem>
                {lookups.categories.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
              </TextField>
              <TextField select label="หน่วยงานเจ้าของฟอร์ม" value={draft.department_id ?? ''} onChange={(event) => setForm('department_id', event.target.value || null)}>
                <MenuItem value="">ฟอร์มส่วนกลาง</MenuItem>
                {lookups.departments.map((department) => <MenuItem key={department.id} value={department.id}>{department.code} — {department.name}</MenuItem>)}
              </TextField>
              <TextField label="ชื่อฉบับ" value={draft.version_name} onChange={(event) => setForm('version_name', event.target.value)} required />
            </Box>
            <TextField
              label="สรุปการเปลี่ยนแปลงของฉบับ"
              value={draft.version_description}
              onChange={(event) => setForm('version_description', event.target.value)}
              placeholder="ระบุสิ่งที่เพิ่ม แก้ไข หรือแตกต่างจากฉบับก่อนหน้า (ไม่บังคับ)"
              multiline
              minRows={2}
            />
            <Autocomplete
              multiple
              options={lookups.tags}
              getOptionLabel={(option) => option.name}
              value={lookups.tags.filter((tag) => draft.tag_ids.includes(tag.id))}
              onChange={(_, selected) => setForm('tag_ids', selected.map((tag) => tag.id))}
              renderInput={(params) => <TextField {...params} label="แท็ก" placeholder="เลือกแท็กเพื่อช่วยค้นหา" />}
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
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                <Chip label={draft.is_template ? 'ประเภท: แม่แบบ' : 'ประเภท: แบบฟอร์ม'} color={draft.is_template ? 'secondary' : 'primary'} variant="outlined" />
                <Chip label={`${draft.sections.length} ส่วน`} color="primary" variant="outlined" />
                <Chip label={`${fieldCount} คำถาม`} color="secondary" variant="outlined" />
                <Chip icon={<WorkspacePremiumOutlinedIcon />} label={`${scoredFieldCount} คำถามให้คะแนน`} color="warning" variant="outlined" />
              </Stack>
              <Stack direction="row" spacing={1.5}>
                <FormControlLabel
                  control={<Checkbox checked={draft.is_private} onChange={(_, checked) => setForm('is_private', checked)} />}
                  label="เฉพาะผู้เกี่ยวข้อง"
                />
              </Stack>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {draft.is_private
                ? 'ผู้สร้าง สมาชิกในหน่วยงานเจ้าของ และผู้ดูแลระบบเท่านั้นที่เห็นและแก้ไขรายการนี้'
                : 'ไม่ได้เลือกเฉพาะผู้เกี่ยวข้อง: ผู้ใช้ที่เข้าสู่ระบบสามารถค้นหาและดูได้ แต่การแก้ไขยังจำกัดเฉพาะผู้สร้าง หน่วยงานเจ้าของ และผู้ดูแลระบบ'}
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
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ alignItems: { sm: 'center' } }}>
                    <Box
                      sx={{
                        minWidth: 64,
                        height: 46,
                        px: 1,
                        display: 'grid',
                        placeItems: 'center',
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
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>น้ำหนักคำถามให้คะแนน</Typography>
                      <Typography variant="caption" sx={{ color: scoringWeightAccent, fontWeight: 500 }}>
                        {scoringWeightStatus}
                      </Typography>
                    </Box>
                    <Button variant="soft" color={scoringWeightAccent} size="sm" onClick={distributeScoringWeights}>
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
                      '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: scoringWeightAccent },
                    }}
                  />
                </Stack>
              </Paper>
            )}
          </Stack>
        </Card>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 288px' }, gap: 2.5, alignItems: 'start' }}>
          <Stack spacing={2}>
            <SortableContext items={draft.sections.map((section) => sectionDndId(section.id))} strategy={verticalListSortingStrategy}>
              {draft.sections.map((section, index) => (
                <SortableSection
                  key={section.id}
                  section={section}
                  index={index}
                  canDelete={draft.sections.length > 1}
                  selectedFieldId={selectedFieldId}
                  onUpdate={(changes) => updateSection(section.id, changes)}
                  onDelete={() => setDraft((current) => ({ ...current, sections: current.sections.filter((item) => item.id !== section.id) }))}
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
            <Button variant="outlined" color={ACCENT.violet} startIcon={AddIcon} onClick={() => setForm('sections', [...draft.sections, createSection(draft.sections.length + 1)])} fullWidth>
              เพิ่มส่วนใหม่
            </Button>
          </Stack>

          <Paper sx={{ position: { lg: 'sticky' }, top: { lg: 84 }, p: 1.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 12px 34px -28px rgba(15,23,42,.55)' }}>
            <Stack spacing={1.5}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>เพิ่มคำถาม</Typography>
                <Typography variant="caption" color="text.secondary">เฉพาะรูปแบบคำตอบที่ใช้กับแบบประเมิน</Typography>
              </Box>
              <Stack spacing={0.75}>
                {supportedTypes.map((type) => (
                  <PaletteItem key={type} type={type} onAdd={() => addFieldToSection(type)} />
                ))}
              </Stack>
              <Divider />
              <Box>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <AutoAwesomeOutlinedIcon sx={{ color: ACCENT.violet, fontSize: 20 }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>เทมเพลตพร้อมใช้</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">รูปแบบพื้นฐานที่ใช้บ่อย กดเพิ่มแล้วแก้ไขต่อได้ทันที</Typography>
              </Box>
              <Stack spacing={0.75}>
                <Typography variant="overline" color="text.secondary">คำถามให้คะแนน</Typography>
                {SCORING_QUESTION_PRESETS.map((preset) => (
                  <QuickTemplateCard
                    key={preset.id}
                    label={preset.label}
                    description={preset.description}
                    onAdd={() => addScoringFieldToSection(preset.id)}
                  />
                ))}
                <Typography variant="overline" color="text.secondary" sx={{ pt: 0.5 }}>ชุดหัวข้อประเมิน</Typography>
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
      </Stack>

      <DragOverlay>
        {activeLabel ? (
          <Paper sx={{ px: 2, py: 1.25, borderRadius: 2, border: '1px solid', borderColor: 'primary.main', boxShadow: 8 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>{activeLabel}</Typography>
          </Paper>
        ) : null}
      </DragOverlay>

      <FormPreviewDrawer key={previewSession} open={previewOpen} draft={draft} onClose={() => setPreviewOpen(false)} />
    </DndContext>
  );
}
