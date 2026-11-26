'use client';

import * as React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { WidgetProps } from '@rjsf/utils';
import { KEYS, type TElement, type TLinkElement, type Value } from 'platejs';
import {
  Plate,
  PlateContent,
  PlateElement,
  type PlateElementProps,
  type RenderNodeWrapper,
  usePlateEditor,
} from 'platejs/react';
import {
  BlockquotePlugin,
  BoldPlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  H4Plugin,
  H5Plugin,
  H6Plugin,
  ItalicPlugin,
  StrikethroughPlugin,
  UnderlinePlugin,
} from '@platejs/basic-nodes/react';
import { FontBackgroundColorPlugin, FontColorPlugin, FontSizePlugin, TextAlignPlugin } from '@platejs/basic-styles/react';
import { IndentPlugin } from '@platejs/indent/react';
import { getLinkAttributes } from '@platejs/link';
import { LinkPlugin } from '@platejs/link/react';
import { CodeBlockPlugin, CodeLinePlugin } from '@platejs/code-block/react';
import { ColumnItemPlugin, ColumnPlugin } from '@platejs/layout/react';
import { TableCellHeaderPlugin, TableCellPlugin, TablePlugin, TableRowPlugin } from '@platejs/table/react';
import { BulletedListRules, OrderedListRules, TaskListRules, isOrderedList } from '@platejs/list';
import { ListPlugin, useTodoListElement, useTodoListElementState } from '@platejs/list/react';
import { BlockDragPlugin } from './BlockDragHandle';
import RichTextToolbar, { DEFAULT_FONT_SIZE } from './RichTextToolbar';
import { htmlToRichText, richTextToHtml, richTextToPlainText } from './richText';

function LinkElement(props: PlateElementProps<TLinkElement>) {
  return (
    <PlateElement
      {...props}
      as="a"
      attributes={{
        ...props.attributes,
        ...getLinkAttributes(props.editor, props.element),
        rel: 'noopener noreferrer',
      }}
    >
      {props.children}
    </PlateElement>
  );
}

function CodeBlockElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} as="pre" attributes={{ ...props.attributes, spellCheck: false }}>
      <code>{props.children}</code>
    </PlateElement>
  );
}

function ColumnGroupElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} className="rt-columns">
      {props.children}
    </PlateElement>
  );
}

function ColumnElement(props: PlateElementProps) {
  const width = typeof props.element.width === 'string' ? Number.parseFloat(props.element.width) : NaN;
  return (
    <PlateElement {...props} className="rt-column" style={{ flex: `${Number.isFinite(width) ? width : 1} 1 0` }}>
      {props.children}
    </PlateElement>
  );
}

function TableElement(props: PlateElementProps) {
  return (
    <PlateElement {...props} className="rt-table-wrap">
      <table className="rt-table">
        <tbody>{props.children}</tbody>
      </table>
    </PlateElement>
  );
}

function TableRowElement(props: PlateElementProps) {
  return <PlateElement {...props} as="tr">{props.children}</PlateElement>;
}

function TableCellElement(props: PlateElementProps) {
  return <PlateElement {...props} as="td">{props.children}</PlateElement>;
}

function TableHeaderCellElement(props: PlateElementProps) {
  return <PlateElement {...props} as="th">{props.children}</PlateElement>;
}

function TodoMarker({ element }: { element: TElement }) {
  const state = useTodoListElementState({ element });
  const { checkboxProps } = useTodoListElement(state);
  return (
    <Box
      component="input"
      type="checkbox"
      contentEditable={false}
      aria-label="ทำเสร็จแล้ว"
      checked={checkboxProps.checked}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => checkboxProps.onCheckedChange(event.target.checked)}
      onMouseDown={checkboxProps.onMouseDown}
      sx={(theme) => ({ position: 'absolute', left: -24, top: '0.4em', m: 0, width: 16, height: 16, cursor: 'pointer', accentColor: theme.palette.primary.main })}
    />
  );
}

/** แทนตัววาดรายการของ ListPlugin เพื่อให้ to-do list มี checkbox */
const renderListWrapper: RenderNodeWrapper = ({ element }) => {
  if (!element.listStyleType) return undefined;
  function ListWrapper({ children }: PlateElementProps) {
    const isTodo = element.listStyleType === 'todo';
    const Tag = isOrderedList(element) ? 'ol' : 'ul';
    return (
      <Tag
        style={{ listStyleType: isTodo ? 'none' : String(element.listStyleType), margin: 0, padding: 0, position: 'relative' }}
        start={typeof element.listStart === 'number' ? element.listStart : undefined}
      >
        {isTodo && <TodoMarker element={element} />}
        <li style={isTodo && element.checked ? { color: 'var(--rt-muted)', textDecoration: 'line-through' } : undefined}>{children}</li>
      </Tag>
    );
  }
  return ListWrapper;
};

const BLOCK_TYPES = [KEYS.p, ...KEYS.heading, KEYS.blockquote];

const RICH_TEXT_PLUGINS = [
  BlockDragPlugin,
  BoldPlugin,
  ItalicPlugin,
  UnderlinePlugin,
  StrikethroughPlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  H4Plugin,
  H5Plugin,
  H6Plugin,
  BlockquotePlugin,
  FontColorPlugin,
  FontBackgroundColorPlugin,
  FontSizePlugin,
  LinkPlugin.withComponent(LinkElement),
  CodeBlockPlugin.withComponent(CodeBlockElement),
  CodeLinePlugin,
  ColumnPlugin.withComponent(ColumnGroupElement),
  ColumnItemPlugin.withComponent(ColumnElement),
  TablePlugin.configure({ options: { disableMerge: true } }).withComponent(TableElement),
  TableRowPlugin.withComponent(TableRowElement),
  TableCellPlugin.withComponent(TableCellElement),
  TableCellHeaderPlugin.withComponent(TableHeaderCellElement),
  TextAlignPlugin.configure({ inject: { targetPlugins: BLOCK_TYPES } }),
  IndentPlugin.configure({ inject: { targetPlugins: BLOCK_TYPES } }),
  ListPlugin.configure({
    inject: { targetPlugins: BLOCK_TYPES },
    render: { belowNodes: renderListWrapper },
    inputRules: [
      TaskListRules.markdown(),
      BulletedListRules.markdown({ variant: '-' }),
      BulletedListRules.markdown({ variant: '*' }),
      OrderedListRules.markdown({ variant: '.' }),
    ],
  }),
];

export interface RichTextFieldProps {
  id?: string;
  /** HTML (or plain text from older data). */
  value: unknown;
  /** HTML, or undefined when the editor is empty. */
  onChange?: (html: string | undefined) => void;
  onBlur?: (html: string | undefined) => void;
  onFocus?: (html: string | undefined) => void;
  readOnly?: boolean;
  label?: string;
  placeholder?: string;
  maxLength?: number;
  /** Editor height while editing (px). */
  minHeight?: number;
  /** `plain` drops the border and background — for showing content inside another surface. */
  variant?: 'boxed' | 'plain';
}

/** RJSF adapter for {@link RichTextField} (text answers in the form renderer). */
export function RichTextWidget(props: WidgetProps) {
  return (
    <RichTextField
      id={props.id}
      value={props.value}
      onChange={(html) => props.onChange(html)}
      onBlur={(html) => props.onBlur(props.id, html)}
      onFocus={(html) => props.onFocus(props.id, html)}
      readOnly={Boolean(props.disabled || props.readonly)}
      label={props.label}
      placeholder={props.placeholder}
      maxLength={typeof props.options.maxLength === 'number' ? props.options.maxLength : undefined}
    />
  );
}

/** Rich text editor that reads and writes the app's HTML format; read-only renders the same HTML safely. */
export function RichTextField(props: RichTextFieldProps) {
  const readOnly = Boolean(props.readOnly);
  const plain = props.variant === 'plain';
  const maxLength = props.maxLength;
  const lastEmitted = React.useRef<string | undefined>(typeof props.value === 'string' ? props.value : undefined);
  const [length, setLength] = React.useState(() => richTextToPlainText(props.value).length);

  const editor = usePlateEditor({
    plugins: RICH_TEXT_PLUGINS,
    value: () => htmlToRichText(props.value),
  });

  // ค่าที่เปลี่ยนจากภายนอก (เช่น กด "เริ่มใหม่") ต้องรีเซ็ตเนื้อหาใน editor
  React.useEffect(() => {
    const external = typeof props.value === 'string' ? props.value : undefined;
    if (external === lastEmitted.current) return;
    lastEmitted.current = external;
    editor.tf.setValue(htmlToRichText(external));
    setLength(richTextToPlainText(external).length);
  }, [editor, props.value]);

  const handleValueChange = ({ value }: { value: Value }) => {
    const html = richTextToHtml(value);
    const text = richTextToPlainText(html);
    const next = text.trim() ? html : undefined;
    setLength(text.length);
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    props.onChange?.(next);
  };

  const overLimit = maxLength !== undefined && length > maxLength;

  return (
    <Stack spacing={0.5}>
      <Box
        id={props.id}
        sx={(theme) => ({
          border: plain ? 0 : '1px solid',
          borderColor: overLimit ? 'error.main' : 'divider',
          borderRadius: 1.25,
          // อ่านอย่างเดียวก็ใช้พื้นขาวมีกรอบ ให้ดูเป็นช่องคำตอบแบบทางการ
          bgcolor: plain ? 'transparent' : 'background.paper',
          transition: 'border-color .18s ease, box-shadow .18s ease',
          '&:hover': readOnly ? undefined : { borderColor: overLimit ? 'error.main' : 'text.disabled' },
          '&:focus-within': {
            borderColor: overLimit ? 'error.main' : 'primary.main',
            boxShadow: `0 0 0 3px ${alpha(overLimit ? theme.palette.error.main : theme.palette.primary.main, 0.12)}`,
          },
          '--rt-muted': theme.palette.text.secondary,
          '& .peak-rich-text': {
            pr: plain ? 0 : 1.75,
            pl: plain ? 0 : readOnly ? 1.75 : 4.5,
            '& .rt-block:hover > .rt-drag-handle': { opacity: 1 },
            '& .rt-block[data-rt-dragging]': { opacity: 0.4 },
            '& .rt-block[data-rt-drop]::after': {
              content: '""',
              position: 'absolute',
              left: 0,
              right: 0,
              height: 2,
              borderRadius: 1,
              bgcolor: 'primary.main',
              pointerEvents: 'none',
            },
            '& .rt-block[data-rt-drop="before"]::after': { top: -2 },
            '& .rt-block[data-rt-drop="after"]::after': { bottom: -2 },
            py: plain ? 0 : 1.5,
            fontSize: DEFAULT_FONT_SIZE,
            lineHeight: 1.7,
            color: plain ? 'inherit' : 'text.primary',
            overflowWrap: 'break-word',
            '& p, & h1, & h2, & h3, & h4, & h5, & h6': { m: 0 },
            '& h1, & h2, & h3, & h4, & h5, & h6': { fontWeight: 600, lineHeight: 1.45, mt: 1 },
            '& h1': { fontSize: 28, fontWeight: 700 },
            '& h2': { fontSize: 24 },
            '& h3': { fontSize: 20 },
            '& h4': { fontSize: 18 },
            '& h5': { fontSize: 17 },
            '& h6': { fontSize: 16, color: 'text.secondary' },
            '& .rt-columns': {
              display: 'flex',
              gap: 1.5,
              my: 0.75,
              [theme.breakpoints.down('sm')]: { flexDirection: 'column' },
            },
            '& .rt-column': {
              minWidth: 0,
              px: readOnly ? 0 : 1.25,
              py: readOnly ? 0 : 0.75,
              border: readOnly ? 0 : '1px dashed',
              borderColor: 'divider',
              borderRadius: 1.5,
              transition: 'border-color .15s ease',
              '&:focus-within': { borderColor: alpha(theme.palette.primary.main, 0.45) },
            },
            '& .rt-table-wrap': { my: 1, overflowX: 'auto' },
            '& .rt-table': {
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'auto',
              '& td, & th': {
                minWidth: 96,
                px: 1.5,
                py: 1,
                border: '1px solid',
                borderColor: 'divider',
                verticalAlign: 'top',
                textAlign: 'left',
              },
              '& th': { fontWeight: 600, bgcolor: alpha(theme.palette.text.primary, 0.03) },
            },
            '& pre': {
              m: 0,
              my: 0.75,
              px: 1.75,
              py: 1.25,
              borderRadius: 1.5,
              bgcolor: 'action.hover',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13.5,
              lineHeight: 1.6,
              overflowX: 'auto',
              tabSize: 2,
              '& code': { fontFamily: 'inherit' },
            },
            '& > :first-of-type': { mt: 0 },
            '& blockquote': { m: 0, my: 0.5, pl: 1.75, borderLeft: '3px solid', borderColor: 'divider', color: 'text.secondary' },
            '& a': { color: 'primary.main', textDecoration: 'underline', textUnderlineOffset: 2 },
            '& ul, & ol': { my: 0 },
            '& li': { pl: 0.25 },
            '& [data-slate-placeholder]': { color: 'text.disabled', opacity: '1 !important' },
          },
        })}
      >
        <Plate editor={editor} readOnly={readOnly} onValueChange={handleValueChange}>
          <RichTextToolbar />
          <PlateContent
            aria-label={props.label || 'คำตอบ'}
            placeholder={props.placeholder || 'พิมพ์คำตอบของคุณ'}
            onBlur={() => props.onBlur?.(lastEmitted.current)}
            onFocus={() => props.onFocus?.(lastEmitted.current)}
            style={{ outline: 'none', minHeight: readOnly ? undefined : props.minHeight ?? 200 }}
            className="peak-rich-text"
          />
        </Plate>
      </Box>
      {maxLength !== undefined && !readOnly && (
        <Typography
          variant="caption"
          color={overLimit ? 'error' : 'text.secondary'}
          sx={{ alignSelf: 'flex-end', fontVariantNumeric: 'tabular-nums' }}
        >
          {length.toLocaleString('th-TH')} / {maxLength.toLocaleString('th-TH')} ตัวอักษร
        </Typography>
      )}
    </Stack>
  );
}
