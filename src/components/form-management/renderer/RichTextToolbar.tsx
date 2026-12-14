'use client';

import { ACCENT } from '@/theme/accents';
import * as React from 'react';
import { insertNormalParagraph } from './insertNormalParagraph';
import {
  Box,
  Button,
  ButtonBase,
  Divider,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import FormatAlignCenterRoundedIcon from '@mui/icons-material/FormatAlignCenterRounded';
import FormatAlignJustifyRoundedIcon from '@mui/icons-material/FormatAlignJustifyRounded';
import FormatAlignLeftRoundedIcon from '@mui/icons-material/FormatAlignLeftRounded';
import FormatAlignRightRoundedIcon from '@mui/icons-material/FormatAlignRightRounded';
import FormatBoldRoundedIcon from '@mui/icons-material/FormatBoldRounded';
import FormatClearRoundedIcon from '@mui/icons-material/FormatClearRounded';
import FormatColorTextRoundedIcon from '@mui/icons-material/FormatColorTextRounded';
import FormatItalicRoundedIcon from '@mui/icons-material/FormatItalicRounded';
import FormatListBulletedRoundedIcon from '@mui/icons-material/FormatListBulletedRounded';
import FormatListNumberedRoundedIcon from '@mui/icons-material/FormatListNumberedRounded';
import FormatStrikethroughRoundedIcon from '@mui/icons-material/FormatStrikethroughRounded';
import FormatUnderlinedRoundedIcon from '@mui/icons-material/FormatUnderlinedRounded';
import BorderColorRoundedIcon from '@mui/icons-material/BorderColorRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import LinkOffRoundedIcon from '@mui/icons-material/LinkOffRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import RedoRoundedIcon from '@mui/icons-material/RedoRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import { KEYS, type TElement, type TRange } from 'platejs';
import {
  useEditorReadOnly,
  useEditorRef,
  useEditorSelector,
  useMarkToolbarButton,
  useMarkToolbarButtonState,
} from 'platejs/react';
import type { Alignment } from '@platejs/basic-styles';
import { TextAlignPlugin } from '@platejs/basic-styles/react';
import { toggleCodeBlock } from '@platejs/code-block';
import { toggleColumnGroup } from '@platejs/layout';
import { TablePlugin } from '@platejs/table/react';
import { ListStyleType, toggleList } from '@platejs/list';
import {
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Check,
  ChevronDown,
  Columns2,
  Columns3,
  FileCode,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  List,
  ListOrdered,
  PanelTop,
  Pilcrow,
  Quote,
  RectangleHorizontal,
  Rows3,
  Square,
  Table,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useListToolbarButton, useListToolbarButtonState } from '@platejs/list/react';
import { unwrapLink, upsertLink } from '@platejs/link';
import { uiPx } from '@/lib/fontScale';

export const TEXT_COLORS = [
  { label: 'ค่าเริ่มต้น', value: '' },
  { label: 'เทา', value: '#6B7280' },
  { label: 'แดง', value: '#DC2626' },
  { label: 'ส้ม', value: '#EA580C' },
  { label: 'เหลือง', value: '#CA8A04' },
  { label: 'เขียว', value: '#16A34A' },
  { label: 'น้ำเงิน', value: '#2563EB' },
  { label: 'ม่วง', value: '#7C3AED' },
];

export const HIGHLIGHT_COLORS = [
  { label: 'ไม่มี', value: '' },
  { label: 'เหลือง', value: '#FEF08A' },
  { label: 'เขียว', value: '#BBF7D0' },
  { label: 'ฟ้า', value: '#BFDBFE' },
  { label: 'ชมพู', value: '#FBCFE8' },
  { label: 'ส้ม', value: '#FED7AA' },
  { label: 'ม่วง', value: '#E9D5FF' },
  { label: 'เทา', value: '#E5E7EB' },
];

type BlockStyle =
  | { id: string; label: string; Icon: LucideIcon; kind: 'block'; type: string }
  | { id: string; label: string; Icon: LucideIcon; kind: 'list'; listStyleType: string }
  | { id: string; label: string; Icon: LucideIcon; kind: 'code' };

const BLOCK_STYLES: BlockStyle[] = [
  { id: 'p', label: 'Text', Icon: Pilcrow, kind: 'block', type: KEYS.p },
  { id: 'h1', label: 'Heading 1', Icon: Heading1, kind: 'block', type: KEYS.h1 },
  { id: 'h2', label: 'Heading 2', Icon: Heading2, kind: 'block', type: KEYS.h2 },
  { id: 'h3', label: 'Heading 3', Icon: Heading3, kind: 'block', type: KEYS.h3 },
  { id: 'h4', label: 'Heading 4', Icon: Heading4, kind: 'block', type: KEYS.h4 },
  { id: 'h5', label: 'Heading 5', Icon: Heading5, kind: 'block', type: KEYS.h5 },
  { id: 'h6', label: 'Heading 6', Icon: Heading6, kind: 'block', type: KEYS.h6 },
  { id: 'disc', label: 'Bulleted list', Icon: List, kind: 'list', listStyleType: ListStyleType.Disc },
  { id: 'decimal', label: 'Numbered list', Icon: ListOrdered, kind: 'list', listStyleType: ListStyleType.Decimal },
  { id: 'todo', label: 'To-do list', Icon: Square, kind: 'list', listStyleType: KEYS.listTodo },
  { id: 'code', label: 'Code', Icon: FileCode, kind: 'code' },
  { id: 'blockquote', label: 'Quote', Icon: Quote, kind: 'block', type: KEYS.blockquote },
];

const COLUMN_LAYOUTS = [
  { count: 2, label: '2 columns', Icon: Columns2 },
  { count: 3, label: '3 columns', Icon: Columns3 },
];

const LIST_PROPS = ['listStyleType', 'indent', 'listStart', 'checked'];

/** ขนาดตัวอักษรเป็น px — ค่าเริ่มต้นของเนื้อหาคือ 16 (ตรงกับ RichTextWidget) */
export const DEFAULT_FONT_SIZE = 16;
const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48];
const MIN_FONT_SIZE = 8;
const MAX_FONT_SIZE = 72;

const ALIGNMENTS = [
  { value: 'left', label: 'ชิดซ้าย', Icon: FormatAlignLeftRoundedIcon },
  { value: 'center', label: 'กึ่งกลาง', Icon: FormatAlignCenterRoundedIcon },
  { value: 'right', label: 'ชิดขวา', Icon: FormatAlignRightRoundedIcon },
  { value: 'justify', label: 'เต็มบรรทัด', Icon: FormatAlignJustifyRoundedIcon },
];

const CLEARABLE_MARKS = [KEYS.bold, KEYS.italic, KEYS.underline, KEYS.strikethrough, KEYS.color, KEYS.backgroundColor, KEYS.fontSize];

const keepEditorFocus = (event: React.MouseEvent) => event.preventDefault();

interface ToolbarButtonProps {
  title: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseDown?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  wide?: boolean;
}

function ToolbarButton({ title, pressed = false, disabled, onClick, onMouseDown = keepEditorFocus, children, wide }: ToolbarButtonProps) {
  return (
    <Tooltip title={title} disableInteractive>
      <span>
        <ButtonBase
          aria-label={title}
          aria-pressed={pressed}
          disabled={disabled}
          onClick={onClick}
          onMouseDown={onMouseDown}
          sx={(theme) => ({
            minWidth: uiPx(30),
            height: uiPx(30),
            px: wide ? 0.75 : 0,
            gap: 0.25,
            borderRadius: 1.5,
            color: pressed ? 'primary.main' : 'text.secondary',
            bgcolor: pressed ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
            transition: 'background-color .15s ease, color .15s ease',
            '&:hover': { bgcolor: pressed ? alpha(theme.palette.primary.main, 0.14) : 'action.hover', color: pressed ? 'primary.main' : 'text.primary' },
            '&.Mui-disabled': { color: 'text.disabled', opacity: 0.6 },
            '& svg': { fontSize: 19 },
          })}
        >
          {children}
        </ButtonBase>
      </span>
    </Tooltip>
  );
}

function ToolbarDivider() {
  return <Box sx={{ width: '1px', height: 18, mx: 0.5, bgcolor: 'divider', flexShrink: 0 }} />;
}

function MarkButton({ nodeType, title, children }: { nodeType: string; title: string; children: React.ReactNode }) {
  const state = useMarkToolbarButtonState({ nodeType });
  const { props } = useMarkToolbarButton(state);
  return <ToolbarButton title={title} {...props}>{children}</ToolbarButton>;
}

function ListButton({ nodeType, title, children }: { nodeType: string; title: string; children: React.ReactNode }) {
  const state = useListToolbarButtonState({ nodeType });
  const { props } = useListToolbarButton(state);
  return <ToolbarButton title={title} {...props}>{children}</ToolbarButton>;
}

function HistoryButtons() {
  const editor = useEditorRef();
  const canUndo = useEditorSelector((current) => current.history.undos.length > 0, []);
  const canRedo = useEditorSelector((current) => current.history.redos.length > 0, []);
  return (
    <>
      <ToolbarButton title="ย้อนกลับ (Ctrl+Z)" disabled={!canUndo} onClick={() => { editor.undo(); editor.tf.focus(); }}>
        <UndoRoundedIcon />
      </ToolbarButton>
      <ToolbarButton title="ทำซ้ำ (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => { editor.redo(); editor.tf.focus(); }}>
        <RedoRoundedIcon />
      </ToolbarButton>
    </>
  );
}

function BlockStyleMenu() {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const currentId = useEditorSelector((state) => {
    const entry = state.api.block();
    if (!entry) return 'p';
    const block = entry[0] as TElement;
    if (block.type === KEYS.codeLine || block.type === KEYS.codeBlock) return 'code';
    if (typeof block.listStyleType === 'string') return block.listStyleType === ListStyleType.Decimal ? 'decimal' : block.listStyleType === KEYS.listTodo ? 'todo' : 'disc';
    return block.type;
  }, []);
  const current = BLOCK_STYLES.find((style) => style.id === currentId) ?? BLOCK_STYLES[0];
  const columnCount = useEditorSelector((state) => {
    const group = state.api.block<TElement>({ above: true, match: { type: KEYS.columnGroup } });
    return group ? group[0].children.length : 0;
  }, []);

  const chooseColumns = (count: number) => {
    setAnchor(null);
    if (count !== columnCount) toggleColumnGroup(editor, { columns: count });
    editor.tf.focus();
  };

  /** เอาคอลัมน์ออก — เนื้อหาทุกคอลัมน์ต่อกันเป็นบล็อกปกติตามลำดับ */
  const removeColumns = () => {
    setAnchor(null);
    const group = editor.api.block({ above: true, match: { type: KEYS.columnGroup } });
    if (group) {
      editor.tf.withoutNormalizing(() => {
        editor.tf.unwrapNodes({ at: group[1], match: { type: KEYS.column }, mode: 'all' });
        editor.tf.unwrapNodes({ at: group[1], match: { type: KEYS.columnGroup } });
      });
    }
    editor.tf.focus();
  };

  /** ล้างรูปแบบเดิมของบล็อก (code / list / heading) ก่อนแปลงเป็นแบบใหม่ */
  const choose = (style: BlockStyle) => {
    setAnchor(null);
    if (style.id !== current.id) {
      if (current.kind === 'code') toggleCodeBlock(editor);
      if (current.kind === 'list') editor.tf.unsetNodes(LIST_PROPS, { match: (node) => 'listStyleType' in node });
      if (style.kind === 'block') {
        editor.tf.setNodes({ type: style.type }, { block: true });
      } else {
        editor.tf.setNodes({ type: KEYS.p }, { block: true });
        if (style.kind === 'list') toggleList(editor, { listStyleType: style.listStyleType });
        else toggleCodeBlock(editor);
      }
    }
    editor.tf.focus();
  };

  return (
    <>
      <Tooltip title="Turn into" disableInteractive>
        <ButtonBase
          onMouseDown={keepEditorFocus}
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-haspopup="menu"
          sx={{
            height: uiPx(30),
            pl: 1,
            pr: 0.5,
            gap: 0.5,
            borderRadius: 1.5,
            color: 'text.primary',
            bgcolor: anchor ? 'action.selected' : 'action.hover',
            '&:hover': { bgcolor: 'action.selected' },
          }}
        >
          <Typography component="span" sx={{ fontSize: 13.5, fontWeight: 500, minWidth: 88, textAlign: 'left' }}>
            {current.label}
          </Typography>
          <ChevronDown size={15} strokeWidth={2} style={{ opacity: 0.6 }} />
        </ButtonBase>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        disableRestoreFocus
        slotProps={{
          paper: { sx: { mt: 0.5, minWidth: 220, maxHeight: 440, borderRadius: 1.5, boxShadow: '0 12px 32px -8px rgba(15,23,42,.18), 0 0 0 1px rgba(15,23,42,.06)' } },
          list: { dense: true, sx: { py: 0.5 } },
        }}
      >
        <ListSubheader disableSticky sx={{ lineHeight: '28px', pt: 0.5, fontSize: 12, fontWeight: 500, color: 'text.secondary', bgcolor: 'transparent' }}>
          Turn into
        </ListSubheader>
        {BLOCK_STYLES.map((style) => {
          const selected = style.id === current.id;
          return (
            <MenuItem
              key={style.id}
              onClick={() => choose(style)}
              sx={{ mx: 0.5, px: 1, py: 0.75, borderRadius: 1.5, gap: 1.25, fontSize: 14 }}
            >
              <style.Icon size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
              <Box component="span" sx={{ flex: 1 }}>{style.label}</Box>
              {selected && <Check size={16} strokeWidth={2} />}
            </MenuItem>
          );
        })}
        <Divider sx={{ my: '4px !important', mx: 1 }} />
        {COLUMN_LAYOUTS.map(({ count, label, Icon }) => (
          <MenuItem
            key={count}
            onClick={() => chooseColumns(count)}
            sx={{ mx: 0.5, px: 1, py: 0.75, borderRadius: 1.5, gap: 1.25, fontSize: 14 }}
          >
            <Icon size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
            <Box component="span" sx={{ flex: 1 }}>{label}</Box>
            {columnCount === count && <Check size={16} strokeWidth={2} />}
          </MenuItem>
        ))}
        {columnCount > 0 && (
          <MenuItem
            onClick={removeColumns}
            sx={{ mx: 0.5, px: 1, py: 0.75, borderRadius: 1.5, gap: 1.25, fontSize: 14, color: 'text.secondary' }}
          >
            <RectangleHorizontal size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
            <Box component="span" sx={{ flex: 1 }}>Remove columns</Box>
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

function FontSizeControl() {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const current = useEditorSelector((state) => {
    const marks = state.api.marks() as Record<string, unknown> | null;
    const size = Number.parseFloat(String(marks?.[KEYS.fontSize] ?? ''));
    return Number.isFinite(size) ? size : DEFAULT_FONT_SIZE;
  }, []);

  const apply = (size: number) => {
    setAnchor(null);
    if (size === DEFAULT_FONT_SIZE) editor.tf.removeMarks(KEYS.fontSize);
    else editor.tf.addMarks({ [KEYS.fontSize]: `${size}px` });
    editor.tf.focus();
  };
  const step = (direction: 1 | -1) => {
    const next = Math.round(current) + direction;
    if (next >= MIN_FONT_SIZE && next <= MAX_FONT_SIZE) apply(next);
  };

  return (
    <>
      <ToolbarButton title="ลดขนาดตัวอักษร" disabled={current <= MIN_FONT_SIZE} onClick={() => step(-1)}>
        <RemoveRoundedIcon sx={{ fontSize: '16px !important' }} />
      </ToolbarButton>
      <ToolbarButton title="ขนาดตัวอักษร" wide onClick={(event) => setAnchor(event.currentTarget)}>
        <Typography component="span" sx={{ fontSize: 13, fontWeight: 500, minWidth: 20, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
          {current}
        </Typography>
      </ToolbarButton>
      <ToolbarButton title="เพิ่มขนาดตัวอักษร" disabled={current >= MAX_FONT_SIZE} onClick={() => step(1)}>
        <AddRoundedIcon sx={{ fontSize: '16px !important' }} />
      </ToolbarButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        disableRestoreFocus
        slotProps={{ paper: { sx: { mt: 0.5, minWidth: 96, maxHeight: 320, borderRadius: 1.25 } } }}
      >
        {FONT_SIZES.map((size) => (
          <MenuItem key={size} selected={size === current} onClick={() => apply(size)} sx={{ fontVariantNumeric: 'tabular-nums', justifyContent: 'space-between' }}>
            {size}
            {size === current && <CheckRoundedIcon fontSize="small" sx={{ ml: 2, color: 'primary.main' }} />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function AlignMenu() {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const currentAlign = useEditorSelector((current) => {
    const entry = current.api.block();
    const align = entry ? (entry[0] as TElement).align : undefined;
    return typeof align === 'string' ? align : 'left';
  }, []);
  const current = ALIGNMENTS.find((item) => item.value === currentAlign) ?? ALIGNMENTS[0];

  const choose = (value: string) => {
    setAnchor(null);
    editor.getTransforms(TextAlignPlugin).textAlign.setNodes(value === 'left' ? 'start' : value as Alignment);
    editor.tf.focus();
  };

  return (
    <>
      <ToolbarButton title="จัดตำแหน่ง" wide onClick={(event) => setAnchor(event.currentTarget)}>
        <current.Icon />
        <KeyboardArrowDownRoundedIcon sx={{ fontSize: '16px !important' }} />
      </ToolbarButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        disableRestoreFocus
        slotProps={{ paper: { sx: { mt: 0.5, borderRadius: 1.25 } } }}
      >
        {ALIGNMENTS.map(({ value, label, Icon }) => (
          <MenuItem key={value} selected={value === current.value} onClick={() => choose(value)}>
            <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
            <ListItemText>{label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function ColorButton({ kind }: { kind: 'color' | 'backgroundColor' }) {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const markKey = kind === 'color' ? KEYS.color : KEYS.backgroundColor;
  const palette = kind === 'color' ? TEXT_COLORS : HIGHLIGHT_COLORS;
  const active = useEditorSelector((current) => {
    const marks = current.api.marks() as Record<string, unknown> | null;
    return typeof marks?.[markKey] === 'string' ? (marks[markKey] as string) : '';
  }, [markKey]);

  const apply = (value: string) => {
    setAnchor(null);
    if (value) editor.tf.addMarks({ [markKey]: value });
    else editor.tf.removeMarks(markKey);
    editor.tf.focus();
  };

  const title = kind === 'color' ? 'สีตัวอักษร' : 'ไฮไลต์';
  const Icon = kind === 'color' ? FormatColorTextRoundedIcon : BorderColorRoundedIcon;
  return (
    <>
      <ToolbarButton title={title} pressed={Boolean(active)} onClick={(event) => setAnchor(event.currentTarget)}>
        <Box sx={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
          <Icon sx={{ fontSize: '17px !important' }} />
          <Box sx={{ position: 'absolute', left: 1, right: 1, bottom: -4, height: 3, borderRadius: 1, bgcolor: active || (kind === 'color' ? 'text.primary' : 'transparent'), border: active || kind === 'color' ? 0 : '1px solid', borderColor: 'divider' }} />
        </Box>
      </ToolbarButton>
      <Popover
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        disableRestoreFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 0.5, p: 1.25, borderRadius: 1.25 } } }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>{title}</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 28px)', gap: 0.75 }}>
          {palette.map((item) => {
            const selected = item.value === active;
            return (
              <Tooltip key={item.label} title={item.label} disableInteractive>
                <ButtonBase
                  aria-label={`${title}: ${item.label}`}
                  onMouseDown={keepEditorFocus}
                  onClick={() => apply(item.value)}
                  sx={(theme) => ({
                    width: uiPx(28),
                    height: uiPx(28),
                    borderRadius: '50%',
                    border: '1px solid',
                    borderColor: item.value ? alpha(theme.palette.common.black, 0.08) : 'divider',
                    bgcolor: item.value || 'background.paper',
                    color: kind === 'color' ? '#fff' : 'text.primary',
                    boxShadow: selected ? `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.primary.main}` : 'none',
                  })}
                >
                  {!item.value && <FormatClearRoundedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />}
                  {item.value && selected && <CheckRoundedIcon sx={{ fontSize: 15 }} />}
                </ButtonBase>
              </Tooltip>
            );
          })}
        </Box>
      </Popover>
    </>
  );
}

function LinkButton() {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [url, setUrl] = React.useState('');
  const [text, setText] = React.useState('');
  const [error, setError] = React.useState('');
  const savedSelection = React.useRef<TRange | null>(null);
  const activeLink = useEditorSelector((current) => {
    const entry = current.api.above<TElement>({ match: { type: current.getType(KEYS.link) } });
    return entry ? String(entry[0].url ?? '') : null;
  }, []);

  const open = (event: React.MouseEvent<HTMLButtonElement>) => {
    savedSelection.current = editor.selection;
    setUrl(activeLink ?? '');
    setText(editor.selection && editor.api.isExpanded() ? editor.api.string(editor.selection) : '');
    setError('');
    setAnchor(event.currentTarget);
  };

  const close = () => {
    setAnchor(null);
    if (savedSelection.current) editor.tf.select(savedSelection.current);
    editor.tf.focus();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = url.trim();
    const normalized = /^(https?:|mailto:|tel:)/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (!trimmed || !/^(https?:\/\/[^\s.]+\.[^\s]+|mailto:\S+|tel:\S+)$/i.test(normalized)) {
      setError('กรุณาระบุลิงก์ให้ถูกต้อง');
      return;
    }
    setAnchor(null);
    if (savedSelection.current) editor.tf.select(savedSelection.current);
    upsertLink(editor, { url: normalized, text: text.trim() || undefined, target: '_blank' });
    editor.tf.focus();
  };

  const remove = () => {
    setAnchor(null);
    if (savedSelection.current) editor.tf.select(savedSelection.current);
    unwrapLink(editor);
    editor.tf.focus();
  };

  return (
    <>
      <ToolbarButton title="แทรกลิงก์" pressed={activeLink !== null} onClick={open}>
        <LinkRoundedIcon />
      </ToolbarButton>
      {activeLink !== null && (
        <ToolbarButton title="นำลิงก์ออก" onClick={() => unwrapLink(editor)}>
          <LinkOffRoundedIcon />
        </ToolbarButton>
      )}
      <Popover
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        disableRestoreFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 0.5, p: 2, width: 320, maxWidth: 'calc(100vw - 32px)', borderRadius: 1.25 } } }}
      >
        <Stack component="form" spacing={1.5} onSubmit={submit}>
          <TextField
            autoFocus
            size="small"
            label="ลิงก์"
            placeholder="https://"
            value={url}
            error={Boolean(error)}
            helperText={error || undefined}
            onChange={(event) => { setUrl(event.target.value); setError(''); }}
          />
          {activeLink === null && (
            <TextField
              size="small"
              label="ข้อความที่แสดง"
              placeholder="ไม่ระบุจะใช้ลิงก์เป็นข้อความ"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          )}
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            {activeLink !== null && <Button color="error" size="small" onClick={remove} sx={{ mr: 'auto' }}>นำลิงก์ออก</Button>}
            <Button size="small" color="inherit" onClick={close}>ยกเลิก</Button>
            <Button size="small" variant="contained" type="submit" disableElevation sx={{ bgcolor: ACCENT.green, '&:hover': { bgcolor: ACCENT.green, filter: 'brightness(0.95)' } }}>บันทึก</Button>
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}

const TABLE_PICKER = { rows: 8, cols: 8 };

function TableButton() {
  const editor = useEditorRef();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [hover, setHover] = React.useState({ rows: 0, cols: 0 });
  const tableState = useEditorSelector((state) => {
    const table = state.api.block<TElement>({ above: true, match: { type: KEYS.table } });
    if (!table) return null;
    const firstRow = table[0].children[0] as TElement | undefined;
    return { header: Boolean(firstRow?.children.every((cell) => (cell as TElement).type === KEYS.th)) };
  }, []);
  const table = editor.getTransforms(TablePlugin);

  const run = (action: () => void) => {
    setAnchor(null);
    action();
    editor.tf.focus();
  };

  const insertTable = (rows: number, cols: number) => run(() => {
    table.insert.table({ rowCount: rows, colCount: cols, header: true }, { select: true });
  });

  const toggleHeaderRow = () => run(() => {
    const entry = editor.api.block<TElement>({ above: true, match: { type: KEYS.table } });
    if (!entry) return;
    const [node, path] = entry;
    const firstRow = node.children[0] as TElement;
    editor.tf.withoutNormalizing(() => {
      firstRow.children.forEach((_, index) => {
        editor.tf.setNodes({ type: tableState?.header ? KEYS.td : KEYS.th }, { at: [...path, 0, index] });
      });
    });
  });

  const tableActions = [
    { label: 'Insert row above', Icon: BetweenHorizontalStart, action: () => table.insert.tableRow({ before: true }) },
    { label: 'Insert row below', Icon: BetweenHorizontalEnd, action: () => table.insert.tableRow() },
    { label: 'Insert column left', Icon: BetweenVerticalStart, action: () => table.insert.tableColumn({ before: true }) },
    { label: 'Insert column right', Icon: BetweenVerticalEnd, action: () => table.insert.tableColumn() },
  ];
  const deleteActions = [
    { label: 'Delete row', Icon: Rows3, action: () => table.remove.tableRow() },
    { label: 'Delete column', Icon: Columns3, action: () => table.remove.tableColumn() },
  ];
  const itemSx = { mx: 0.5, px: 1, py: 0.75, borderRadius: 1.5, gap: 1.25, fontSize: 14 };

  return (
    <>
      <ToolbarButton
        title={tableState ? 'จัดการตาราง' : 'แทรกตาราง'}
        pressed={Boolean(tableState)}
        onClick={(event) => {
          setHover({ rows: 0, cols: 0 });
          setAnchor(event.currentTarget);
        }}
      >
        <Table size={18} strokeWidth={1.75} />
      </ToolbarButton>

      {tableState ? (
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          disableRestoreFocus
          slotProps={{
            paper: { sx: { mt: 0.5, minWidth: 220, borderRadius: 1.5, boxShadow: '0 12px 32px -8px rgba(15,23,42,.18), 0 0 0 1px rgba(15,23,42,.06)' } },
            list: { dense: true, sx: { py: 0.5 } },
          }}
        >
          <ListSubheader disableSticky sx={{ lineHeight: '28px', pt: 0.5, fontSize: 12, fontWeight: 500, color: 'text.secondary', bgcolor: 'transparent' }}>
            Table
          </ListSubheader>
          {tableActions.map(({ label, Icon, action }) => (
            <MenuItem key={label} onClick={() => run(action)} sx={itemSx}>
              <Icon size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
              <Box component="span" sx={{ flex: 1 }}>{label}</Box>
            </MenuItem>
          ))}
          <MenuItem onClick={toggleHeaderRow} sx={itemSx}>
            <PanelTop size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
            <Box component="span" sx={{ flex: 1 }}>Header row</Box>
            {tableState.header && <Check size={16} strokeWidth={2} />}
          </MenuItem>
          <Divider sx={{ my: '4px !important', mx: 1 }} />
          {deleteActions.map(({ label, Icon, action }) => (
            <MenuItem key={label} onClick={() => run(action)} sx={itemSx}>
              <Icon size={16} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.8 }} />
              <Box component="span" sx={{ flex: 1 }}>{label}</Box>
            </MenuItem>
          ))}
          <MenuItem onClick={() => run(() => table.remove.table())} sx={{ ...itemSx, color: 'error.main' }}>
            <Trash2 size={16} strokeWidth={1.75} style={{ flexShrink: 0 }} />
            <Box component="span" sx={{ flex: 1 }}>Delete table</Box>
          </MenuItem>
        </Menu>
      ) : (
        <Popover
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          disableRestoreFocus
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          slotProps={{ paper: { sx: { mt: 0.5, p: 1.5, borderRadius: 1.5 } } }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {hover.rows ? `${hover.cols} × ${hover.rows}` : 'แทรกตาราง'}
          </Typography>
          <Box
            onMouseLeave={() => setHover({ rows: 0, cols: 0 })}
            sx={{ display: 'grid', gridTemplateColumns: `repeat(${TABLE_PICKER.cols}, 18px)`, gap: '3px' }}
          >
            {Array.from({ length: TABLE_PICKER.rows * TABLE_PICKER.cols }, (_, index) => {
              const row = Math.floor(index / TABLE_PICKER.cols) + 1;
              const col = (index % TABLE_PICKER.cols) + 1;
              const active = row <= hover.rows && col <= hover.cols;
              return (
                <ButtonBase
                  key={index}
                  aria-label={`ตาราง ${col} คอลัมน์ ${row} แถว`}
                  onMouseDown={keepEditorFocus}
                  onMouseEnter={() => setHover({ rows: row, cols: col })}
                  onFocus={() => setHover({ rows: row, cols: col })}
                  onClick={() => insertTable(row, col)}
                  sx={(theme) => ({
                    width: 18,
                    height: 18,
                    borderRadius: 0.75,
                    border: '1px solid',
                    borderColor: active ? 'primary.main' : 'divider',
                    bgcolor: active ? alpha(theme.palette.primary.main, 0.12) : 'background.paper',
                  })}
                />
              );
            })}
          </Box>
        </Popover>
      )}
    </>
  );
}

function NormalParagraphButton() {
  const editor = useEditorRef();
  return <ToolbarButton title="ขึ้นย่อหน้าปกติ (Ctrl+Shift+Enter)" onClick={() => insertNormalParagraph(editor)} wide>
    <Pilcrow size={18} />
    <Typography variant="caption">ขึ้นย่อหน้าปกติ</Typography>
  </ToolbarButton>;
}

function ClearFormattingButton() {
  const editor = useEditorRef();
  return (
    <ToolbarButton
      title="ล้างรูปแบบ"
      onClick={() => {
        if (editor.api.some({ match: { type: KEYS.codeBlock } })) toggleCodeBlock(editor);
        editor.tf.removeMarks(CLEARABLE_MARKS);
        editor.tf.setNodes({ type: KEYS.p }, { block: true });
        editor.tf.unsetNodes(['align', ...LIST_PROPS]);
        editor.tf.focus();
      }}
    >
      <FormatClearRoundedIcon />
    </ToolbarButton>
  );
}

export default function RichTextToolbar() {
  const readOnly = useEditorReadOnly();
  if (readOnly) return null;
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        rowGap: 0.25,
        columnGap: 0.25,
        px: 0.75,
        py: 0.5,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <HistoryButtons />
      <NormalParagraphButton />
      <ToolbarDivider />
      <BlockStyleMenu />
      <ToolbarDivider />
      <FontSizeControl />
      <ToolbarDivider />
      <MarkButton nodeType={KEYS.bold} title="ตัวหนา (Ctrl+B)"><FormatBoldRoundedIcon /></MarkButton>
      <MarkButton nodeType={KEYS.italic} title="ตัวเอียง (Ctrl+I)"><FormatItalicRoundedIcon /></MarkButton>
      <MarkButton nodeType={KEYS.underline} title="ขีดเส้นใต้ (Ctrl+U)"><FormatUnderlinedRoundedIcon /></MarkButton>
      <MarkButton nodeType={KEYS.strikethrough} title="ขีดฆ่า (Ctrl+Shift+X)"><FormatStrikethroughRoundedIcon /></MarkButton>
      <ColorButton kind="color" />
      <ColorButton kind="backgroundColor" />
      <ToolbarDivider />
      <LinkButton />
      <TableButton />
      <ToolbarDivider />
      <ListButton nodeType={ListStyleType.Disc} title="รายการแบบจุด"><FormatListBulletedRoundedIcon /></ListButton>
      <ListButton nodeType={ListStyleType.Decimal} title="รายการแบบตัวเลข"><FormatListNumberedRoundedIcon /></ListButton>
      <AlignMenu />
      <ToolbarDivider />
      <ClearFormattingButton />
    </Stack>
  );
}
