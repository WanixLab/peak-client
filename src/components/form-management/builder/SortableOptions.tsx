'use client';

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box, IconButton, Stack, TextField, Typography } from '@mui/material';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import type { BuilderOptionDraft } from '@/models';
import { alert } from '@/components/alert/AlertProvider';

interface Props {
  options: BuilderOptionDraft[];
  fixed: boolean;
  onReorder: (options: BuilderOptionDraft[]) => void;
  onUpdate: (id: string, changes: Partial<BuilderOptionDraft>) => void;
  onDelete: (id: string) => void;
}

// Option scores are edited on the Rubric page, so rows carry only the label.
const columns = '32px 22px minmax(0, 1fr) 32px';

function OptionRow({ option, index, fixed, onUpdate, onDelete }: Pick<Props, 'fixed' | 'onUpdate' | 'onDelete'> & { option: BuilderOptionDraft; index: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: option.id, disabled: fixed });
  return <Box ref={setNodeRef} sx={{ display: 'grid', gridTemplateColumns: columns, gap: { xs: 0.5, sm: 1 }, alignItems: 'center', transform: CSS.Transform.toString(transform), transition, position: 'relative', zIndex: isDragging ? 1 : 'auto', bgcolor: 'background.paper', opacity: isDragging ? 0.75 : 1, borderRadius: 1 }}>
    <IconButton ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={fixed} size="small" aria-label={`ลากเพื่อย้ายตัวเลือกที่ ${index + 1}`} data-testid="builder-option-drag-handle" sx={{ cursor: fixed ? 'default' : 'grab', touchAction: 'none', '&:active': { cursor: 'grabbing' } }}>
      <DragIndicatorIcon fontSize="small" />
    </IconButton>
    <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>{index + 1}</Typography>
    <TextField size="small" value={option.label} placeholder={`ตัวเลือกที่ ${index + 1}`} onChange={(event) => onUpdate(option.id, { label: event.target.value })} slotProps={{ htmlInput: { 'aria-label': `ข้อความตัวเลือกที่ ${index + 1}`, 'data-testid': 'builder-option-label-input' } }} fullWidth />
    {!fixed && <IconButton color="error" size="small" aria-label={`ลบตัวเลือกที่ ${index + 1}`} data-testid="builder-option-delete-button" onClick={() => void (async () => { if (await alert.confirm('ลบตัวเลือก?', `ลบตัวเลือก “${option.label || `ที่ ${index + 1}`}”`, { icon: 'warning', danger: true, confirmText: 'ลบ', cancelText: 'ยกเลิก' })) onDelete(option.id); })()}><DeleteOutlineIcon fontSize="small" /></IconButton>}
  </Box>;
}

export default function SortableOptions({ options, fixed, onReorder, onUpdate, onDelete }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  return <Stack spacing={1}>
    <Box sx={{ display: 'grid', gridTemplateColumns: columns, gap: { xs: 0.5, sm: 1 } }}>
      <Typography variant="caption" sx={{ gridColumn: 3 }}>ข้อความตัวเลือก</Typography>
    </Box>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
      if (fixed || !over || active.id === over.id) return;
      const from = options.findIndex((option) => option.id === active.id);
      const to = options.findIndex((option) => option.id === over.id);
      if (from >= 0 && to >= 0) onReorder(arrayMove(options, from, to));
    }}>
      <SortableContext items={options.map((option) => option.id)} strategy={verticalListSortingStrategy}>
        {options.map((option, index) => <OptionRow key={option.id} option={option} index={index} fixed={fixed} onUpdate={onUpdate} onDelete={onDelete} />)}
      </SortableContext>
    </DndContext>
  </Stack>;
}
