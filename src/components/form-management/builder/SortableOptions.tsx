'use client';

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box, IconButton, Stack, TextField, Typography } from '@mui/material';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import type { BuilderOptionDraft } from '@/models';

interface Props {
  options: BuilderOptionDraft[];
  scored: boolean;
  fixed: boolean;
  onReorder: (options: BuilderOptionDraft[]) => void;
  onUpdate: (id: string, changes: Partial<BuilderOptionDraft>) => void;
  onDelete: (id: string) => void;
}

const columns = (scored: boolean) => scored
  ? { xs: '28px 18px minmax(0, 1fr) 76px 28px', sm: '32px 22px minmax(0, 1fr) 112px 32px' }
  : '32px 22px minmax(0, 1fr) 32px';

function OptionRow({ option, index, scored, fixed, onUpdate, onDelete }: Pick<Props, 'scored' | 'fixed' | 'onUpdate' | 'onDelete'> & { option: BuilderOptionDraft; index: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: option.id, disabled: fixed });
  return <Box ref={setNodeRef} sx={{ display: 'grid', gridTemplateColumns: columns(scored), gap: { xs: 0.5, sm: 1 }, alignItems: 'center', transform: CSS.Transform.toString(transform), transition, position: 'relative', zIndex: isDragging ? 1 : 'auto', bgcolor: 'background.paper', opacity: isDragging ? 0.75 : 1, borderRadius: 1 }}>
    <IconButton ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={fixed} size="small" aria-label={`ลากเพื่อย้ายตัวเลือกที่ ${index + 1}`} sx={{ cursor: fixed ? 'default' : 'grab', touchAction: 'none', '&:active': { cursor: 'grabbing' } }}>
      <DragIndicatorIcon fontSize="small" />
    </IconButton>
    <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>{index + 1}</Typography>
    <TextField size="small" value={option.label} placeholder={`ตัวเลือกที่ ${index + 1}`} onChange={(event) => onUpdate(option.id, { label: event.target.value })} slotProps={{ htmlInput: { 'aria-label': `ข้อความตัวเลือกที่ ${index + 1}` } }} fullWidth />
    {scored && <TextField size="small" type="number" value={option.score ?? ''} placeholder="เช่น 5" onChange={(event) => onUpdate(option.id, { score: event.target.value === '' ? undefined : Number(event.target.value) })} slotProps={{ htmlInput: { 'aria-label': `คะแนนตัวเลือกที่ ${index + 1}`, step: 'any' } }} fullWidth />}
    {!fixed && <IconButton color="error" size="small" aria-label={`ลบตัวเลือกที่ ${index + 1}`} onClick={() => onDelete(option.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
  </Box>;
}

export default function SortableOptions({ options, scored, fixed, onReorder, onUpdate, onDelete }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  return <Stack spacing={1}>
    <Box sx={{ display: 'grid', gridTemplateColumns: columns(scored), gap: { xs: 0.5, sm: 1 } }}>
      <Typography variant="caption" sx={{ gridColumn: 3 }}>ข้อความตัวเลือก</Typography>
      {scored && <Typography variant="caption" sx={{ gridColumn: 4 }}>คะแนน</Typography>}
    </Box>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
      if (fixed || !over || active.id === over.id) return;
      const from = options.findIndex((option) => option.id === active.id);
      const to = options.findIndex((option) => option.id === over.id);
      if (from >= 0 && to >= 0) onReorder(arrayMove(options, from, to));
    }}>
      <SortableContext items={options.map((option) => option.id)} strategy={verticalListSortingStrategy}>
        {options.map((option, index) => <OptionRow key={option.id} option={option} index={index} scored={scored} fixed={fixed} onUpdate={onUpdate} onDelete={onDelete} />)}
      </SortableContext>
    </DndContext>
  </Stack>;
}
