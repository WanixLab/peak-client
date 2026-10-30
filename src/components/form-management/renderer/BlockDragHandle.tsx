'use client';

import * as React from 'react';
import { Box } from '@mui/material';
import { GripVertical } from 'lucide-react';
import {
  createPlatePlugin,
  type PlateEditor,
  type PlateElementProps,
  type RenderNodeWrapper,
  useReadOnly,
} from 'platejs/react';

/**
 * ลากบล็อกระดับบนสุดเพื่อย้ายตำแหน่ง ใช้ pointer events เอง (ไม่ใช้ @platejs/dnd)
 * เพราะ HTML5 drag ของ react-dnd ใช้บนมือถือไม่ได้ — แบบนี้ใช้ได้ทั้งเมาส์และนิ้ว
 * ตาราง / คอลัมน์ / code block ย้ายได้ทั้งก้อน
 */

const BLOCK_SELECTOR = '[data-rt-block]';

function topLevelBlocks(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)).filter(
    (node) => node.parentElement?.closest(BLOCK_SELECTOR) === null,
  );
}

/** ตำแหน่งที่จะวาง (0..n) — ก่อนบล็อกที่เคอร์เซอร์อยู่ครึ่งบน */
function dropIndexAt(blocks: HTMLElement[], clientY: number): number {
  const index = blocks.findIndex((block) => {
    const rect = block.getBoundingClientRect();
    return clientY < rect.top + rect.height / 2;
  });
  return index === -1 ? blocks.length : index;
}

function startBlockDrag(editor: PlateEditor, handle: HTMLElement, fromIndex: number, event: React.PointerEvent) {
  const root = handle.closest('[data-slate-editor]');
  if (!root) return;
  event.preventDefault();
  const blocks = topLevelBlocks(root);
  const source = blocks[fromIndex];
  let dropIndex = fromIndex;
  let moved = false;

  const clearIndicator = () => blocks.forEach((block) => block.removeAttribute('data-rt-drop'));
  const onMove = (moveEvent: PointerEvent) => {
    moved = true;
    source?.setAttribute('data-rt-dragging', '');
    dropIndex = dropIndexAt(blocks, moveEvent.clientY);
    clearIndicator();
    if (dropIndex === fromIndex || dropIndex === fromIndex + 1) return;
    if (dropIndex < blocks.length) blocks[dropIndex].setAttribute('data-rt-drop', 'before');
    else blocks[blocks.length - 1]?.setAttribute('data-rt-drop', 'after');
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    document.body.style.removeProperty('cursor');
    document.body.style.removeProperty('user-select');
    clearIndicator();
    source?.removeAttribute('data-rt-dragging');
    if (!moved || dropIndex === fromIndex || dropIndex === fromIndex + 1) return;
    const to = dropIndex > fromIndex ? dropIndex - 1 : dropIndex;
    editor.tf.moveNodes({ at: [fromIndex], to: [to] });
    editor.tf.select(editor.api.start([to]));
    editor.tf.focus();
  };

  document.body.style.cursor = 'grabbing';
  document.body.style.userSelect = 'none';
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
}

function DraggableBlock({ editor, path, children }: PlateElementProps & { children: React.ReactNode }) {
  const readOnly = useReadOnly();
  if (readOnly) return <>{children}</>;
  return (
    <Box data-rt-block="" className="rt-block" sx={{ position: 'relative' }}>
      <Box
        contentEditable={false}
        className="rt-drag-handle"
        role="button"
        aria-label="ลากเพื่อย้าย"
        title="ลากเพื่อย้าย"
        onPointerDown={(event: React.PointerEvent<HTMLDivElement>) => startBlockDrag(editor, event.currentTarget, path[0], event)}
        sx={{
          position: 'absolute',
          left: -26,
          top: 2,
          width: 20,
          height: 24,
          display: 'grid',
          placeItems: 'center',
          borderRadius: 1,
          color: 'text.disabled',
          cursor: 'grab',
          touchAction: 'none',
          userSelect: 'none',
          opacity: 0,
          transition: 'opacity .15s ease, background-color .15s ease',
          '&:hover': { bgcolor: 'action.hover', color: 'text.secondary' },
          '@media (pointer: coarse)': { opacity: 0.6 },
        }}
      >
        <GripVertical size={16} strokeWidth={2} />
      </Box>
      {children}
    </Box>
  );
}

const renderDraggable: RenderNodeWrapper = ({ path }) => {
  if (path.length !== 1) return undefined;
  return function DraggableWrapper(props) {
    return <DraggableBlock {...props}>{props.children}</DraggableBlock>;
  };
};

export const BlockDragPlugin = createPlatePlugin({
  key: 'blockDrag',
  render: { aboveNodes: renderDraggable },
});
