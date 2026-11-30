import { KEYS } from 'platejs';
import type { PlateEditor } from 'platejs/react';

/** Insert outside the current top-level block, including tables and columns. */
export function insertNormalParagraph(editor: PlateEditor) {
  const path = editor.selection?.focus.path;
  const index = path ? path[0] + 1 : editor.children.length;
  editor.tf.insertNodes({ type: KEYS.p, children: [{ text: '' }] }, { at: [index], select: true });
  // Clear all pending marks so typing starts with the editor's default style.
  editor.marks = null;
  editor.tf.focus();
}
