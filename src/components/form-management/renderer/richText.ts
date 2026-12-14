/**
 * คำตอบแบบข้อความถูกเก็บเป็น HTML string (เก็บลง value_text ได้ตรง ๆ)
 * ไฟล์นี้แปลงค่าของ Plate editor <-> HTML ในรูปแบบของเราเอง (ไม่พึ่งตัวแปลง HTML ของ Plate
 * เพราะตัวนั้นแปลง to-do list กลับเป็นรายการแบบจุด) และดึงข้อความล้วนออกจาก HTML
 * เพื่อใช้นับจำนวนตัวอักษรและเทียบเงื่อนไข
 */
import type { Descendant, TElement, TText, Value } from 'platejs';

const ORDERED_STYLES = new Set(['decimal', 'lower-alpha', 'upper-alpha', 'lower-roman', 'upper-roman']);

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const SAFE_COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i;
const SAFE_FONT_SIZE = /^\d{1,2}(\.\d+)?px$/;
const SAFE_URL = /^(https?:|mailto:|tel:)/i;
const BLOCK_TAGS: Record<string, string> = { p: 'p', h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6', blockquote: 'blockquote' };
const ALIGNMENTS = new Set(['center', 'right', 'justify', 'end']);

function leafToHtml(leaf: TText): string {
  let html = escapeHtml(leaf.text).replace(/\n/g, '<br>');
  if (!html) return '';
  if (leaf.bold) html = `<strong>${html}</strong>`;
  if (leaf.italic) html = `<em>${html}</em>`;
  if (leaf.underline) html = `<u>${html}</u>`;
  if (leaf.strikethrough) html = `<s>${html}</s>`;
  const styles = [
    typeof leaf.color === 'string' && SAFE_COLOR.test(leaf.color) ? `color:${leaf.color}` : '',
    typeof leaf.backgroundColor === 'string' && SAFE_COLOR.test(leaf.backgroundColor) ? `background-color:${leaf.backgroundColor}` : '',
    typeof leaf.fontSize === 'string' && SAFE_FONT_SIZE.test(leaf.fontSize) ? `font-size:${leaf.fontSize}` : '',
  ].filter(Boolean);
  if (styles.length) html = `<span style="${styles.join(';')}">${html}</span>`;
  return html;
}

function inlineToHtml(element: TElement): string {
  return element.children.map((child) => {
    if ('text' in child) return leafToHtml(child as TText);
    const inline = child as TElement;
    const content = inlineToHtml(inline);
    if (inline.type === 'a' && typeof inline.url === 'string' && SAFE_URL.test(inline.url)) {
      return `<a href="${escapeHtml(inline.url)}" target="_blank" rel="noopener noreferrer">${content}</a>`;
    }
    return content;
  }).join('');
}

function nodeText(node: Descendant): string {
  return 'text' in node ? (node as TText).text : (node as TElement).children.map(nodeText).join('');
}

function alignStyle(block: TElement): string {
  return typeof block.align === 'string' && ALIGNMENTS.has(block.align) ? `text-align:${block.align}` : '';
}

/** รวมบรรทัดรายการที่ติดกันให้อยู่ใน ul/ol เดียว ระดับย่อยเก็บไว้ใน aria-level */
export function richTextToHtml(value: Descendant[]): string {
  const parts: string[] = [];
  let openList: string | null = null;
  let openListKey: string | null = null;
  const closeList = () => {
    if (openList) parts.push(`</${openList}>`);
    openList = null;
    openListKey = null;
  };

  (value as TElement[]).forEach((block) => {
    if (block.type === 'table') {
      closeList();
      const rows = (block.children as TElement[]).map((row) => {
        const cells = (row.children as TElement[]).map((cell) => {
          const tag = cell.type === 'th' ? 'th' : 'td';
          return `<${tag}>${richTextToHtml(cell.children)}</${tag}>`;
        });
        return `<tr>${cells.join('')}</tr>`;
      });
      parts.push(`<table><tbody>${rows.join('')}</tbody></table>`);
      return;
    }
    if (block.type === 'column_group') {
      closeList();
      const columns = (block.children as TElement[]).map((column) => {
        const width = typeof column.width === 'string' && /^\d+(\.\d+)?%$/.test(column.width) ? column.width : '';
        const flex = width ? Number.parseFloat(width) : 1;
        return `<div data-column${width ? ` data-width="${width}"` : ''} style="flex:${flex} 1 0;min-width:0">${richTextToHtml(column.children)}</div>`;
      });
      parts.push(`<div data-columns="${columns.length}" style="display:flex;gap:16px">${columns.join('')}</div>`);
      return;
    }
    if (block.type === 'code_block') {
      closeList();
      const code = block.children.map((line) => nodeText(line)).join('\n');
      parts.push(`<pre><code>${escapeHtml(code)}</code></pre>`);
      return;
    }
    const content = inlineToHtml(block);
    const listStyleType = typeof block.listStyleType === 'string' ? block.listStyleType : '';
    if (listStyleType) {
      const isTodo = listStyleType === 'todo';
      const tag = ORDERED_STYLES.has(listStyleType) ? 'ol' : 'ul';
      const listKey = isTodo ? 'todo' : tag;
      if (openListKey !== listKey) {
        closeList();
        parts.push(isTodo ? '<ul data-list="todo">' : `<${tag}>`);
        openList = tag;
        openListKey = listKey;
      }
      const level = Number(block.indent) || 1;
      const styles = [level > 1 ? `margin-left:${(level - 1) * 24}px` : '', alignStyle(block)].filter(Boolean);
      const checked = isTodo ? ` data-checked="${block.checked ? 'true' : 'false'}"` : '';
      parts.push(`<li aria-level="${level}"${checked}${styles.length ? ` style="${styles.join(';')}"` : ''}>${content}</li>`);
      return;
    }
    closeList();
    const tag = BLOCK_TAGS[block.type] ?? 'p';
    const styles = [alignStyle(block), Number(block.indent) > 0 ? `margin-left:${Number(block.indent) * 24}px` : ''].filter(Boolean);
    parts.push(`<${tag}${styles.length ? ` style="${styles.join(';')}"` : ''}>${content}</${tag}>`);
  });
  closeList();
  return parts.join('');
}

export function looksLikeHtml(value: unknown): boolean {
  return typeof value === 'string' && /^\s*<(p|h[1-6]|blockquote|pre|div|table|ul|ol|li|strong|em|u|s|span|a|br)\b/i.test(value);
}

/** ข้อความล้วนจากคำตอบ (รองรับทั้งคำตอบเก่าที่เป็นข้อความธรรมดาและ HTML) */
export function richTextToPlainText(value: unknown): string {
  if (typeof value !== 'string') return '';
  if (!looksLikeHtml(value)) return value;
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h[1-6]|blockquote|pre|div|tr)>/gi, '\n')
    .replace(/<\/(td|th)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

type Marks = Partial<Record<'bold' | 'italic' | 'underline' | 'strikethrough' | 'color' | 'backgroundColor' | 'fontSize', string | boolean>>;

const emptyParagraph = (): TElement => ({ type: 'p', children: [{ text: '' }] });

function readInlines(node: Node, marks: Marks): Descendant[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text ? [{ text, ...marks }] : [];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const element = node as HTMLElement;
  const tag = element.tagName.toLowerCase();
  if (tag === 'br') return [{ text: '\n', ...marks }];

  const next: Marks = { ...marks };
  if (tag === 'strong' || tag === 'b') next.bold = true;
  if (tag === 'em' || tag === 'i') next.italic = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'strike' || tag === 'del') next.strikethrough = true;
  const style = element.getAttribute('style') ?? '';
  const color = style.match(/(?:^|;)\s*color:\s*([^;]+)/i)?.[1]?.trim();
  if (color && SAFE_COLOR.test(color)) next.color = color;
  const background = style.match(/background-color:\s*([^;]+)/i)?.[1]?.trim();
  if (background && SAFE_COLOR.test(background)) next.backgroundColor = background;
  const fontSize = style.match(/font-size:\s*([^;]+)/i)?.[1]?.trim();
  if (fontSize && SAFE_FONT_SIZE.test(fontSize)) next.fontSize = fontSize;

  const children = Array.from(element.childNodes).flatMap((child) => readInlines(child, next));
  const href = tag === 'a' ? element.getAttribute('href') ?? '' : '';
  if (href && SAFE_URL.test(href)) {
    return [{ type: 'a', url: href, target: '_blank', children: children.length ? children : [{ text: '' }] } as TElement];
  }
  return children;
}

/** Slate ต้องมี text node คั่นก่อน/หลัง inline element เสมอ */
function normalizeInlines(children: Descendant[]): Descendant[] {
  const result: Descendant[] = [];
  children.forEach((child) => {
    const isInline = !('text' in child);
    if (isInline && (!result.length || !('text' in result[result.length - 1]))) result.push({ text: '' });
    result.push(child);
  });
  if (!result.length || !('text' in result[result.length - 1])) result.push({ text: '' });
  return result;
}

function blockProps(element: HTMLElement): Record<string, unknown> {
  const align = element.style.textAlign;
  return ALIGNMENTS.has(align) ? { align } : {};
}

/** แปลง HTML ที่เราบันทึกไว้ (หรือข้อความธรรมดาของคำตอบเก่า) กลับเป็นค่าเริ่มต้นของ editor */
export function htmlToRichText(value: unknown): Value {
  if (typeof value !== 'string' || !value.trim()) return [emptyParagraph()];
  if (!looksLikeHtml(value)) {
    return value.split('\n').map((line) => ({ type: 'p', children: [{ text: line }] }));
  }
  if (typeof DOMParser === 'undefined') return [emptyParagraph()];

  const { body } = new DOMParser().parseFromString(`<!doctype html><html><body>${value}</body></html>`, 'text/html');
  const blocks = parseBlocks(body);
  return blocks.length ? blocks : [emptyParagraph()];
}

function parseBlocks(container: HTMLElement): TElement[] {
  const blocks: TElement[] = [];
  container.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent?.trim()) blocks.push({ type: 'p', children: [{ text: node.textContent }] });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    const tag = element.tagName.toLowerCase();

    if (tag === 'table') {
      const rows = Array.from(element.querySelectorAll('tr')).map((row) => {
        const cells = Array.from(row.children).filter((cell) => /^t[dh]$/i.test(cell.tagName)) as HTMLElement[];
        return {
          type: 'tr',
          children: cells.map((cell) => {
            const content = parseBlocks(cell);
            return { type: cell.tagName.toLowerCase(), children: content.length ? content : [emptyParagraph()] };
          }),
        };
      }).filter((row) => row.children.length);
      if (!rows.length) return;
      // ทุกแถวต้องมีจำนวนช่องเท่ากัน ไม่งั้น Plate จะคำนวณคอลัมน์ผิด
      const width = Math.max(...rows.map((row) => row.children.length));
      rows.forEach((row) => {
        while (row.children.length < width) row.children.push({ type: 'td', children: [emptyParagraph()] });
      });
      blocks.push({ type: 'table', children: rows });
      return;
    }
    if (tag === 'div' && element.hasAttribute('data-columns')) {
      const columns = Array.from(element.children).filter((child) => child.hasAttribute('data-column')) as HTMLElement[];
      if (!columns.length) return;
      blocks.push({
        type: 'column_group',
        children: columns.map((column) => {
          const content = parseBlocks(column);
          return {
            type: 'column',
            ...(column.dataset.width ? { width: column.dataset.width } : {}),
            children: content.length ? content : [emptyParagraph()],
          };
        }),
      });
      return;
    }
    if (tag === 'div') {
      blocks.push(...parseBlocks(element));
      return;
    }
    if (tag === 'pre') {
      blocks.push({
        type: 'code_block',
        children: (element.textContent ?? '').split('\n').map((line) => ({ type: 'code_line', children: [{ text: line }] })),
      });
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const isTodo = element.dataset.list === 'todo';
      // Plate เก็บแต่ละข้อเป็นรายการแยกกัน ต้องบอกเลขเริ่มเอง ไม่งั้นทุกข้อขึ้นเลข 1
      const counts: number[] = [];
      element.querySelectorAll(':scope > li').forEach((li) => {
        const item = li as HTMLElement;
        const level = Number(item.getAttribute('aria-level')) || 1;
        counts.length = Math.min(counts.length, level + 1);
        counts[level] = (counts[level] ?? 0) + 1;
        const listStyleType = isTodo ? 'todo' : tag === 'ol' ? 'decimal' : 'disc';
        blocks.push({
          type: 'p',
          listStyleType,
          indent: level,
          ...(tag === 'ol' && counts[level] > 1 ? { listStart: counts[level] } : {}),
          ...(isTodo ? { checked: item.dataset.checked === 'true' } : {}),
          ...blockProps(item),
          children: normalizeInlines(Array.from(item.childNodes).flatMap((child) => readInlines(child, {}))),
        });
      });
      return;
    }
    const type = BLOCK_TAGS[tag] ?? 'p';
    const indent = Number.parseInt(element.style.marginLeft, 10) / 24;
    blocks.push({
      type,
      ...blockProps(element),
      ...(indent > 0 ? { indent } : {}),
      children: normalizeInlines(Array.from(element.childNodes).flatMap((child) => readInlines(child, {}))),
    });
  });
  return blocks;
}
