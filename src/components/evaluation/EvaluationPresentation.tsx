'use client';

import * as React from 'react';
import { Box, ButtonBase, Dialog, Stack, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import Chip from '@/components/common/Chip';
import { RichTextField } from '@/components/form-management/renderer/RichTextWidget';
import { componentsConfig, STATUS_META, themeConfig } from '@/config';
import { SHADOW } from '@/theme/surfaces';
import type { PresentationItem, PresentationSection } from './presentationItems';

const { colors } = themeConfig;
const HEADER = componentsConfig.pageHeader;

/** สีโหมดสว่างของระบบเสมอ (ไม่ตาม dark mode) เพราะอ่านชัดกว่าบนโปรเจคเตอร์; `muted` เข้มกว่าปกติให้อ่านได้จากไกล */
const INK = {
  text: colors.light.textPrimary,
  muted: '#4B5563',
  line: colors.light.divider,
  paper: colors.light.backgroundPaper,
  canvas: colors.light.backgroundDefault,
  accent: colors.primary,
};

const ZOOM_KEY = 'peak:evaluation-presentation-zoom';
const ZOOM = { min: 0.7, max: 1.8, step: 0.1 };

/** ขนาดอิงความกว้างจอ: ที่จอ 1440px หนึ่งหน่วย = 1px แล้วคูณด้วยค่า ก− / ก+ */
const size = (value: number) => `calc(${value} * var(--u))`;
const screenUnit = () => Math.max(0.6, Math.min(2, window.innerWidth / 1440));

function readZoom(): number {
  try {
    const value = Number(window.localStorage.getItem(ZOOM_KEY));
    return value >= ZOOM.min && value <= ZOOM.max ? value : 1;
  } catch {
    return 1;
  }
}

type Block = { key: string; title: string; item?: undefined } | { key: string; title?: undefined; item: PresentationItem };

/**
 * Fill each page up to `available`. A section that runs over starts the next page with its title again,
 * because question numbers restart in every section; a title never stays alone at the bottom of a page.
 */
function paginate(blocks: Block[], heights: number[], available: number): number[][] {
  const pages: number[][] = [];
  let current: number[] = [];
  let used = 0;
  let heading: number | undefined;
  blocks.forEach((block, index) => {
    const kept = current.length && !blocks[current[current.length - 1]].item ? current.slice(0, -1) : current;
    if (kept.length && used + heights[index] > available) {
      pages.push(kept);
      current = block.item && heading !== undefined ? [heading] : [];
      used = current.reduce((sum, item) => sum + heights[item], 0);
    }
    if (!block.item) heading = index;
    current.push(index);
    used += heights[index];
  });
  if (current.length) pages.push(current);
  return pages;
}

function SectionTitle({ title, continued }: { title: string; continued: boolean }) {
  return (
    <Box component="h2" sx={{ m: 0, pt: size(22), pb: size(8), fontSize: size(24), fontWeight: 600, lineHeight: 1.35, color: INK.accent, overflowWrap: 'anywhere' }}>
      {title}
      {continued && <Box component="span" sx={{ color: INK.muted, fontWeight: 400 }}> (ต่อ)</Box>}
    </Box>
  );
}

/** ตัวเลขล้วนไม่มีกรอบ: คะแนนชิดขวา คะแนนเต็มชิดซ้าย เครื่องหมาย / จึงตรงแนวกันทุกแถว */
function Score({ score, maxScore }: { score: number; maxScore?: number }) {
  return (
    <Box
      data-testid="evaluation-presentation-score"
      sx={{ flexShrink: 0, display: 'flex', alignItems: 'baseline', gap: size(10), whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}
    >
      <Box component="span" sx={{ minWidth: size(76), textAlign: 'right', fontSize: size(48), fontWeight: 700, color: INK.accent }}>{score}</Box>
      {maxScore !== undefined && <Box component="span" sx={{ minWidth: size(52), fontSize: size(26), color: INK.muted }}>/ {maxScore}</Box>}
    </Box>
  );
}

/**
 * ความคิดเห็นแสดงด้วยตัวเดียวกับหน้ากรอก จึงได้หัวข้อ รายการ ตาราง และสีครบ
 * ใช้ CSS zoom ขยายทั้งก้อน เพราะขนาดตัวอักษรที่ผู้ประเมินเลือกเก็บเป็น px ตายตัว
 */
function Comment({ html, unit }: { html?: string; unit: number }) {
  return (
    <Box
      data-testid="evaluation-presentation-comment"
      sx={{
        zoom: unit * 1.625,
        minWidth: 0,
        color: INK.text,
        // จอนี้เป็นโหมดสว่างเสมอ จึงทับสีที่ editor ดึงจาก theme
        '&& .peak-rich-text': {
          '& h6, & blockquote': { color: INK.muted },
          '& blockquote, & .rt-table td, & .rt-table th': { borderColor: INK.line },
          '& .rt-table th, & pre': { bgcolor: INK.canvas },
          '& a': { color: INK.accent },
        },
        '&& > div > div': { '--rt-muted': INK.muted },
      }}
    >
      <RichTextField value={html} readOnly variant="plain" label="ความคิดเห็น" />
    </Box>
  );
}

function ItemRow({ item, divider, unit }: { item: PresentationItem; divider: boolean; unit: number }) {
  const comment = item.isComment && item.answered;
  return (
    <Box
      data-testid="evaluation-presentation-item"
      sx={{
        py: size(13),
        borderTop: `1px solid ${divider ? INK.line : 'transparent'}`,
        display: 'grid',
        gridTemplateColumns: comment ? '1fr' : { xs: '1fr', sm: 'minmax(0, 1fr) fit-content(45%)' },
        columnGap: size(32),
        rowGap: size(8),
        alignItems: 'center',
      }}
    >
      <Box sx={{ display: 'flex', gap: size(14), minWidth: 0, fontSize: size(30), fontWeight: 500, lineHeight: 1.4 }}>
        {item.number !== undefined && <Box component="span" sx={{ flexShrink: 0, minWidth: size(30), color: INK.muted, fontWeight: 400, fontVariantNumeric: 'tabular-nums' }}>{item.number}.</Box>}
        <Box component="span" sx={{ minWidth: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.question}</Box>
      </Box>
      {comment ? (
        <Box sx={{ minWidth: 0, ml: item.number !== undefined ? size(44) : 0, pl: size(18), borderLeft: `${size(3)} solid ${INK.line}` }}><Comment html={item.text} unit={unit} /></Box>
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: { xs: 'space-between', sm: 'flex-end' }, gap: size(16), minWidth: 0, pl: { xs: item.number !== undefined ? size(44) : 0, sm: 0 } }}>
          {(item.text || !item.answered) && (
            <Box sx={{ minWidth: 0, textAlign: { sm: 'right' }, fontSize: size(26), fontWeight: item.answered && item.score === undefined ? 600 : 400, lineHeight: 1.35, overflowWrap: 'anywhere', color: item.answered ? INK.text : INK.muted }}>
              {item.answered ? item.text : 'ยังไม่ให้คะแนน'}
            </Box>
          )}
          {item.score !== undefined && <Box sx={{ ml: { xs: 'auto', sm: 0 } }}><Score score={item.score} maxScore={item.maxScore} /></Box>}
        </Box>
      )}
    </Box>
  );
}

const controlSx = {
  minWidth: 44, height: 44, px: 1, gap: 0.75, borderRadius: 1.25, fontSize: 17, fontWeight: 500, fontFamily: 'inherit', color: INK.muted,
  transition: `background-color ${componentsConfig.transition}, color ${componentsConfig.transition}`,
  '&:hover, &[aria-pressed=true]': { bgcolor: alpha(INK.accent, 0.08), color: INK.accent },
  '&.Mui-focusVisible': { outline: `3px solid ${INK.accent}`, outlineOffset: -2 },
  '&.Mui-disabled': { opacity: 0.35 },
} as const;

/** เส้นคั่นระหว่างกลุ่มเครื่องมือ */
const ToolDivider = () => <Box aria-hidden sx={{ width: '1px', height: 24, mx: 0.5, bgcolor: INK.line }} />;

/**
 * โหมดขึ้นจอ: แสดงเฉพาะคะแนนที่เลือก ตัวอักษรใหญ่ สำหรับฉายโปรเจคเตอร์
 * แบ่งหน้าตามความสูงจริงของจอ จึงไม่ต้องเลื่อน — เปลี่ยนหน้าด้วยลูกศรหรือรีโมตพรีเซนต์ (PageUp / PageDown)
 */
export default function EvaluationPresentation({ title, targetName, sections, submitted, onClose }: {
  title: string;
  targetName: string;
  sections: PresentationSection[];
  submitted: boolean;
  onClose: () => void;
}) {
  const status = submitted ? STATUS_META.evaluation.submitted : STATUS_META.status.DRAFT;
  const [zoom, setZoom] = React.useState(readZoom);
  const [screen, setScreen] = React.useState(screenUnit);
  const unit = zoom * screen;
  const [showComments, setShowComments] = React.useState(false);
  const [page, setPage] = React.useState(0);
  const [pages, setPages] = React.useState<number[][]>([]);
  const [stage, setStage] = React.useState<HTMLElement | null>(null);
  const [measure, setMeasure] = React.useState<HTMLElement | null>(null);

  const hasComments = sections.some((section) => section.items.some((item) => item.isComment && item.answered));
  const blocks = React.useMemo<Block[]>(() => sections.flatMap((section): Block[] => {
    const items = section.items.filter((item) => !item.isComment || (showComments && item.answered));
    if (!items.length) return [];
    return [
      ...(section.title ? [{ key: `title-${section.id}`, title: section.title }] : []),
      ...items.map((item) => ({ key: `${section.id}-${item.id}`, item })),
    ];
  }), [sections, showComments]);

  // วัดความสูงจริงจากชุดที่ซ่อนไว้ แล้วแบ่งหน้าใหม่ทุกครั้งที่ขนาดจอ ขนาดตัวอักษร หรือเนื้อหาเปลี่ยน
  React.useEffect(() => {
    if (!stage || !measure) return;
    const update = () => {
      setScreen(screenUnit());
      const heights = Array.from(measure.children, (child) => child.getBoundingClientRect().height);
      if (heights.length === blocks.length) setPages(paginate(blocks, heights, stage.clientHeight));
    };
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [stage, measure, blocks]);

  // ออกจากเต็มจอ (Esc) = ปิดโหมดนี้ด้วย; เบราว์เซอร์ที่ไม่ยอมให้เต็มจอก็ยังใช้งานในหน้าต่างได้
  const closeRef = React.useRef(onClose);
  React.useEffect(() => { closeRef.current = onClose; }, [onClose]);
  React.useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) closeRef.current(); };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  const pageCount = Math.max(1, pages.length);
  const current = Math.min(page, pageCount - 1);
  const shown = pages[current] ?? [];
  const go = (next: number) => setPage(Math.max(0, Math.min(pageCount - 1, next)));
  const changeZoom = (step: number) => {
    const next = Math.round(Math.max(ZOOM.min, Math.min(ZOOM.max, zoom + step)) * 10) / 10;
    setZoom(next);
    try { window.localStorage.setItem(ZOOM_KEY, String(next)); } catch { /* จำค่าไม่ได้ก็ยังปรับขนาดได้ */ }
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') go(current + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(current - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(pageCount - 1);
    else return;
    event.preventDefault();
  };

  return (
    <Dialog
      fullScreen
      open
      onClose={onClose}
      onKeyDown={onKeyDown}
      aria-label={`ผลการประเมิน ${targetName}`}
      data-testid="evaluation-presentation"
      slotProps={{ paper: { sx: { bgcolor: INK.canvas, backgroundImage: 'none', color: INK.text, overflow: 'hidden', '--u': `${unit}px` } } }}
    >
      <Stack sx={{ height: '100%', gap: { xs: 1.5, sm: 2 }, p: { xs: 1.5, sm: 2.5 } }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{
            flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', px: { xs: 2, sm: size(36) }, py: size(18), color: '#fff', borderRadius: HEADER.radius,
            background: `linear-gradient(135deg, ${colors.primary} 0%, ${HEADER.gradientTo} 100%)`,
            boxShadow: `0 12px 32px -24px ${alpha(HEADER.gradientTo, 0.6)}`,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ fontSize: size(22), lineHeight: 1.4, color: alpha('#fff', 0.9), overflowWrap: 'anywhere' }}>{title}</Box>
            <Box component="h1" sx={{ m: 0, fontSize: size(42), fontWeight: 700, lineHeight: 1.25, overflowWrap: 'anywhere' }} data-testid="evaluation-presentation-target">{targetName}</Box>
          </Box>
          {/* Chip กลางของระบบ ขยายตามขนาดตัวอักษรของจอ วางบนพื้นขาวให้สีสถานะอ่านออกบน gradient */}
          <Box sx={{ flexShrink: 0, display: 'flex', borderRadius: 1.5, bgcolor: INK.paper, '& > span': { height: size(46), px: size(16), gap: size(8), fontSize: size(22) }, '& svg': { fontSize: size(26) } }}>
            <Chip variant="plain" label={status.label} color={status.color} icon={status.icon} testId="evaluation-presentation-status" />
          </Box>
        </Stack>

        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', px: { xs: 2, sm: size(36) }, py: size(4), borderRadius: HEADER.radius, bgcolor: INK.paper, boxShadow: SHADOW.base }}>
          {/* คำถามเดียวที่ยาวกว่าหนึ่งหน้าจอยังเลื่อนอ่านได้ */}
          <Box key={current} ref={setStage} sx={{ position: 'relative', flex: 1, minWidth: 0, overflowX: 'hidden', overflowY: 'auto' }}>
            {shown.map((index, position) => {
              const block = blocks[index];
              if (!block) return null;
              return block.item
                ? <ItemRow key={block.key} item={block.item} unit={unit} divider={position > 0 && Boolean(blocks[shown[position - 1]]?.item)} />
                : <SectionTitle key={block.key} title={block.title} continued={Boolean(pages[current - 1]?.includes(index))} />;
            })}
            {!blocks.length && <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: size(30), color: INK.muted }}>ยังไม่มีคะแนนให้แสดง</Box>}
            <Box sx={{ position: 'absolute', inset: 0, height: 0, overflow: 'hidden', visibility: 'hidden' }} aria-hidden>
              <Box ref={setMeasure}>{blocks.map((block) => (
                <Box key={block.key} sx={{ display: 'flow-root' }}>{block.item ? <ItemRow item={block.item} divider unit={unit} /> : <SectionTitle title={block.title} continued />}</Box>
              ))}</Box>
            </Box>
          </Box>
        </Box>

        {/* แถบเครื่องมือเดียวกลางจอ: เปลี่ยนหน้า | ขนาดตัวอักษร ความคิดเห็น | ปิด */}
        <Stack direction="row" sx={{ flexShrink: 0, alignSelf: 'center', alignItems: 'center', p: 0.5, borderRadius: HEADER.radius, bgcolor: INK.paper, boxShadow: SHADOW.base }}>
          {pageCount > 1 && <>
            <ButtonBase sx={controlSx} disabled={current === 0} onClick={() => go(current - 1)} aria-label="หน้าก่อนหน้า" data-testid="evaluation-presentation-previous-button"><ChevronLeftRoundedIcon /></ButtonBase>
            <Box aria-live="polite" sx={{ minWidth: 52, textAlign: 'center', whiteSpace: 'nowrap', fontSize: 17, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{current + 1} / {pageCount}</Box>
            <ButtonBase sx={controlSx} disabled={current === pageCount - 1} onClick={() => go(current + 1)} aria-label="หน้าถัดไป" data-testid="evaluation-presentation-next-button"><ChevronRightRoundedIcon /></ButtonBase>
            <ToolDivider />
          </>}
          <ButtonBase sx={controlSx} disabled={zoom <= ZOOM.min} onClick={() => changeZoom(-ZOOM.step)} aria-label="ลดขนาดตัวอักษร" data-testid="evaluation-presentation-zoom-out-button">ก−</ButtonBase>
          <ButtonBase sx={controlSx} disabled={zoom >= ZOOM.max} onClick={() => changeZoom(ZOOM.step)} aria-label="เพิ่มขนาดตัวอักษร" data-testid="evaluation-presentation-zoom-in-button">ก+</ButtonBase>
          {hasComments && <Tooltip title={showComments ? 'ซ่อนความคิดเห็น' : 'แสดงความคิดเห็น'}>
            <ButtonBase sx={controlSx} aria-label="แสดงความคิดเห็น" aria-pressed={showComments} onClick={() => setShowComments((value) => !value)} data-testid="evaluation-presentation-comments-button"><ChatBubbleOutlineRoundedIcon fontSize="small" /></ButtonBase>
          </Tooltip>}
          <ToolDivider />
          <Tooltip title="ปิด (Esc)">
            <ButtonBase sx={controlSx} onClick={onClose} aria-label="ปิด" data-testid="evaluation-presentation-close-button"><CloseRoundedIcon /></ButtonBase>
          </Tooltip>
        </Stack>
      </Stack>
    </Dialog>
  );
}
