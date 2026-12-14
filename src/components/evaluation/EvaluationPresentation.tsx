'use client';

import * as React from 'react';
import { Box, ButtonBase, Dialog, Stack, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded';
import Chip from '@/components/common/Chip';
import { RichTextField } from '@/components/form-management/renderer/RichTextWidget';
import { componentsConfig, themeConfig, type StatusMeta } from '@/config';
import { RADIUS } from '@/theme/surfaces';
import type { PresentationItem, PresentationSection } from './presentationItems';

const { colors } = themeConfig;

/** สีโหมดสว่างของระบบเสมอ (ไม่ตาม dark mode) เพราะอ่านชัดกว่าบนโปรเจคเตอร์; `muted` เข้มกว่าปกติให้อ่านได้จากไกล */
export const INK = {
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
export const size = (value: number) => `calc(${value} * var(--u))`;
/** หัว เนื้อหา และแถบเครื่องมืออยู่ในคอลัมน์กลางจอเดียวกัน คำถามกับคะแนนจึงไม่ห่างกันจนกวาดตาข้ามแถว */
const columnSx = { width: '100%', maxWidth: size(1200), mx: 'auto' } as const;
const screenUnit = () => Math.max(0.6, Math.min(2, window.innerWidth / 1440));

function readZoom(): number {
  try {
    const value = Number(window.localStorage.getItem(ZOOM_KEY));
    return value >= ZOOM.min && value <= ZOOM.max ? value : 1;
  } catch {
    return 1;
  }
}

type Block = { key: string; title: string; byline?: string; pageBreak?: boolean; item?: undefined } | { key: string; title?: undefined; item: PresentationItem };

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
    if (kept.length && ((!block.item && block.pageBreak) || used + heights[index] > available)) {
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

function SectionTitle({ title, byline, continued }: { title: string; byline?: string; continued: boolean }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, alignItems: 'baseline', justifyContent: 'space-between', columnGap: size(32), pt: size(26), pb: size(6), lineHeight: 1.35 }}>
      <Box component="h2" sx={{ m: 0, minWidth: 0, fontSize: size(22), fontWeight: 600, color: INK.accent, overflowWrap: 'anywhere' }}>
        {title}
        {continued && <Box component="span" sx={{ color: INK.muted, fontWeight: 400 }}> (ต่อ)</Box>}
      </Box>
      {byline && <Box sx={{ flexShrink: { sm: 0 }, maxWidth: { sm: '45%' }, fontSize: size(22), fontWeight: 500, color: INK.text, overflowWrap: 'anywhere' }} data-testid="evaluation-presentation-byline">{byline}</Box>}
    </Box>
  );
}

/** คะแนนชิดขวา คะแนนเต็มชิดซ้าย เครื่องหมาย / จึงตรงแนวกันทุกแถว */
function Score({ score, maxScore }: { score: number; maxScore?: number }) {
  return (
    <Box
      data-testid="evaluation-presentation-score"
      sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: size(8), whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}
    >
      <Box component="span" sx={{ fontSize: size(46), fontWeight: 700, color: INK.text }}>{score}</Box>
      {maxScore !== undefined && <Box component="span" sx={{ minWidth: size(58), fontSize: size(24), color: INK.muted }}>/ {maxScore}</Box>}
    </Box>
  );
}

/** คำตอบที่เลือก เหนือแถบสัดส่วนคะแนน — เทียบข้อที่คะแนนเต็มไม่เท่ากันได้ด้วยตา */
function ScoreBar({ score, maxScore, text }: { score: number; maxScore?: number; text?: string }) {
  const percent = maxScore ? Math.max(0, Math.min(100, (score / maxScore) * 100)) : undefined;
  return (
    <Box sx={{ minWidth: 0 }}>
      {text && <Box sx={{ mb: percent === undefined ? 0 : size(8), fontSize: size(24), lineHeight: 1.35, color: INK.muted, overflowWrap: 'anywhere' }}>{text}</Box>}
      {percent !== undefined && <Box aria-hidden sx={{ height: size(8), borderRadius: 99, overflow: 'hidden', bgcolor: alpha(INK.accent, 0.1) }}>
        <Box sx={{ width: `${percent}%`, height: '100%', borderRadius: 99, bgcolor: INK.accent }} />
      </Box>}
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
  const scored = item.score !== undefined;
  const indent = item.number !== undefined ? size(48) : 0;
  return (
    <Box
      data-testid="evaluation-presentation-item"
      sx={{
        py: size(16),
        borderTop: `1px solid ${divider ? INK.line : 'transparent'}`,
        display: 'grid',
        gridTemplateColumns: comment ? 'minmax(0, 1fr)' : {
          xs: scored ? `minmax(0, 1fr) minmax(${size(150)}, auto)` : 'minmax(0, 1fr)',
          sm: scored ? `minmax(0, 1fr) ${size(260)} minmax(${size(150)}, auto)` : 'minmax(0, 1fr) fit-content(45%)',
        },
        columnGap: size(32),
        rowGap: size(10),
        alignItems: 'center',
      }}
    >
      <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, display: 'flex', minWidth: 0, fontSize: size(30), fontWeight: 500, lineHeight: 1.4 }}>
        {item.number !== undefined && <Box component="span" sx={{ flexShrink: 0, minWidth: indent, color: INK.muted, fontWeight: 400, fontVariantNumeric: 'tabular-nums' }}>{item.number}</Box>}
        <Box component="span" sx={{ minWidth: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.question}</Box>
      </Box>
      {comment ? (
        <Box sx={{ minWidth: 0, ml: indent, px: size(22), py: size(16), borderRadius: RADIUS.card, bgcolor: INK.canvas }}><Comment html={item.text} unit={unit} /></Box>
      ) : item.score !== undefined ? (
        <>
          <Box sx={{ minWidth: 0, pl: { xs: indent, sm: 0 } }}><ScoreBar score={item.score} maxScore={item.maxScore} text={item.text} /></Box>
          <Score score={item.score} maxScore={item.maxScore} />
        </>
      ) : (
        <Box sx={{ minWidth: 0, pl: { xs: indent, sm: 0 }, textAlign: { sm: 'right' }, fontSize: size(26), fontWeight: item.answered ? 600 : 400, lineHeight: 1.35, overflowWrap: 'anywhere', color: item.answered ? INK.text : INK.muted }}>
          {item.answered ? item.text : 'ยังไม่ให้คะแนน'}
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

/** มีผู้รับการประเมินหลายราย: เลื่อนพ้นหน้าสุดท้ายไปรายถัดไป หรือกลับไปเลือกจากรายชื่อ */
export interface PresentationPeople {
  index: number;
  count: number;
  onChange: (index: number) => void;
  onPick: () => void;
}

/**
 * โหมดขึ้นจอ: แสดงเฉพาะคะแนนที่เลือก ตัวอักษรใหญ่ สำหรับฉายโปรเจคเตอร์
 * แบ่งหน้าตามความสูงจริงของจอ จึงไม่ต้องเลื่อน — เปลี่ยนหน้าด้วยลูกศรหรือรีโมตพรีเซนต์ (PageUp / PageDown)
 */
export default function EvaluationPresentation({ title, targetCode, targetName, sections, status, total, people, screen: override, commentsShown = false, onClose }: {
  title: string;
  targetCode?: string;
  targetName: string;
  sections: PresentationSection[];
  status?: StatusMeta;
  /** คะแนนรวม แสดงที่หัวจอ */
  total?: { score: number; maxScore?: number };
  people?: PresentationPeople;
  /** แสดงแทนเนื้อหา เช่น หน้าเลือกรายชื่อ กำลังโหลด — ซ่อนปุ่มเปลี่ยนหน้าด้วย */
  screen?: React.ReactNode;
  /** เปิดมาแล้วเห็นความคิดเห็นเลย */
  commentsShown?: boolean;
  onClose: () => void;
}) {
  const [zoom, setZoom] = React.useState(readZoom);
  const [screen, setScreen] = React.useState(screenUnit);
  const unit = zoom * screen;
  const [showComments, setShowComments] = React.useState(commentsShown);
  // จำหน้าไว้คู่กับรายที่ดูอยู่ เปลี่ยนรายแล้วจึงเริ่มหน้าแรกเสมอ
  const [position, setPosition] = React.useState({ person: 0, page: 0 });
  const [pages, setPages] = React.useState<number[][]>([]);
  const [stage, setStage] = React.useState<HTMLElement | null>(null);
  const [measure, setMeasure] = React.useState<HTMLElement | null>(null);

  const hasComments = sections.some((section) => section.items.some((item) => item.isComment && item.answered));
  const blocks = React.useMemo<Block[]>(() => sections.flatMap((section): Block[] => {
    const items = section.items.filter((item) => !item.isComment || (showComments && item.answered));
    if (!items.length) return [];
    return [
      ...(section.title ? [{ key: `title-${section.id}`, title: section.title, byline: section.byline, pageBreak: section.pageBreak }] : []),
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
  const person = people?.index ?? 0;
  const current = position.person === person ? Math.min(position.page, pageCount - 1) : 0;
  const shown = pages[current] ?? [];
  const lastPerson = (people?.count ?? 1) - 1;
  const go = (next: number) => setPosition({ person, page: Math.max(0, Math.min(pageCount - 1, next)) });
  const selectPerson = (index: number, startPage = 0) => { people?.onChange(index); setPosition({ person: index, page: startPage }); };
  const atStart = current === 0 && person === 0;
  const atEnd = current === pageCount - 1 && person === lastPerson;
  const goNext = () => {
    if (current < pageCount - 1) go(current + 1);
    else if (person < lastPerson) selectPerson(person + 1);
  };
  // ย้อนไปคนก่อนหน้า = หน้าสุดท้ายของคนนั้น (ยังไม่รู้จำนวนหน้า จึงให้ `current` ตัดให้พอดีเอง)
  const goPrevious = () => {
    if (current > 0) go(current - 1);
    else if (person > 0) selectPerson(person - 1, Number.MAX_SAFE_INTEGER);
  };
  const changeZoom = (step: number) => {
    const next = Math.round(Math.max(ZOOM.min, Math.min(ZOOM.max, zoom + step)) * 10) / 10;
    setZoom(next);
    try { window.localStorage.setItem(ZOOM_KEY, String(next)); } catch { /* จำค่าไม่ได้ก็ยังปรับขนาดได้ */ }
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (override || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') goNext();
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') goPrevious();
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
      slotProps={{ paper: { sx: { bgcolor: INK.paper, backgroundImage: 'none', color: INK.text, overflow: 'hidden', '--u': `${unit}px` } } }}
    >
      <Stack sx={{ height: '100%', px: { xs: 2, sm: 4 } }}>
        <Stack
          component="header"
          direction="row"
          spacing={2}
          sx={{ ...columnSx, flexShrink: 0, alignItems: 'center', justifyContent: 'space-between', pt: size(30), pb: size(22), borderBottom: `1px solid ${INK.line}` }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ fontSize: size(22), lineHeight: 1.4, color: INK.muted, overflowWrap: 'anywhere' }}>{title}</Box>
            <Box component="h1" sx={{ m: 0, fontSize: size(42), fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }} data-testid="evaluation-presentation-target">
              {targetName}
              {targetCode && <Box component="span" sx={{ ml: size(16), fontSize: size(26), fontWeight: 400, color: INK.muted }}>{targetCode}</Box>}
            </Box>
            {people && !override && lastPerson > 0 && <ButtonBase
              onClick={people.onPick}
              data-testid="evaluation-presentation-people-button"
              sx={{ ...controlSx, height: 'auto', minHeight: 32, ml: -1, fontSize: size(20) }}
            >
              รายที่ {person + 1} จาก {people.count}
              <Box component="span" sx={{ ml: 0.5, color: INK.accent }}>เปลี่ยน</Box>
              <UnfoldMoreRoundedIcon sx={{ fontSize: size(22), color: INK.accent }} />
            </ButtonBase>}
          </Box>
          <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ flexShrink: 0, alignItems: { xs: 'flex-end', sm: 'center' }, gap: { xs: 0.5, sm: size(28) } }}>
            {total && <Box data-testid="evaluation-presentation-total" sx={{ textAlign: 'right' }}>
              <Box sx={{ fontSize: size(20), lineHeight: 1.3, color: INK.muted }}>คะแนนรวม</Box>
              <Box sx={{ whiteSpace: 'nowrap', lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
                <Box component="span" sx={{ fontSize: size(46), fontWeight: 700, color: INK.accent }}>{total.score}</Box>
                {total.maxScore !== undefined && <Box component="span" sx={{ ml: size(8), fontSize: size(24), color: INK.muted }}>/ {total.maxScore}</Box>}
              </Box>
            </Box>}
            {/* Chip กลางของระบบ ขยายตามขนาดตัวอักษรของจอ */}
            {status && <Box sx={{ display: 'flex', '& > span': { height: size(42), px: size(14), gap: size(8), fontSize: size(20) }, '& svg': { fontSize: size(24) } }}>
              <Chip variant="plain" label={status.label} color={status.color} icon={status.icon} testId="evaluation-presentation-status" />
            </Box>}
          </Stack>
        </Stack>

        <Box sx={{ ...columnSx, flex: 1, minHeight: 0, display: 'flex' }}>
          {override ? <Box sx={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>{override}</Box> : <>
          {/* คำถามเดียวที่ยาวกว่าหนึ่งหน้าจอยังเลื่อนอ่านได้ */}
          <Box key={`${person}-${current}`} ref={setStage} sx={{ position: 'relative', flex: 1, minWidth: 0, overflowX: 'hidden', overflowY: 'auto',
            '@keyframes presentation-page': { from: { opacity: 0 } },
            '@media (prefers-reduced-motion: no-preference)': { animation: 'presentation-page .25s ease-out' },
          }}>
            {shown.map((index, position) => {
              const block = blocks[index];
              if (!block) return null;
              return block.item
                ? <ItemRow key={block.key} item={block.item} unit={unit} divider={position > 0 && Boolean(blocks[shown[position - 1]]?.item)} />
                : <SectionTitle key={block.key} title={block.title} byline={position === 0 ? block.byline : undefined} continued={Boolean(pages[current - 1]?.includes(index))} />;
            })}
            {!blocks.length && <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: size(30), color: INK.muted }}>ยังไม่มีคะแนนให้แสดง</Box>}
            <Box sx={{ position: 'absolute', inset: 0, height: 0, overflow: 'hidden', visibility: 'hidden' }} aria-hidden>
              <Box ref={setMeasure}>{blocks.map((block) => (
                <Box key={block.key} sx={{ display: 'flow-root' }}>{block.item ? <ItemRow item={block.item} divider unit={unit} /> : <SectionTitle title={block.title} byline={block.byline} continued />}</Box>
              ))}</Box>
            </Box>
          </Box>
          </>}
        </Box>

        {/* ซ้าย: การแสดงผล | กลาง: เปลี่ยนหน้า | ขวา: ปิด */}
        <Box component="footer" sx={{ ...columnSx, flexShrink: 0, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', py: 1 }}>
          <Stack direction="row" sx={{ ml: -1 }}>
            <ButtonBase sx={controlSx} disabled={zoom <= ZOOM.min} onClick={() => changeZoom(-ZOOM.step)} aria-label="ลดขนาดตัวอักษร" data-testid="evaluation-presentation-zoom-out-button">ก−</ButtonBase>
            <ButtonBase sx={controlSx} disabled={zoom >= ZOOM.max} onClick={() => changeZoom(ZOOM.step)} aria-label="เพิ่มขนาดตัวอักษร" data-testid="evaluation-presentation-zoom-in-button">ก+</ButtonBase>
            {hasComments && !override && <Tooltip title={showComments ? 'ซ่อนความคิดเห็น' : 'แสดงความคิดเห็น'}>
              <ButtonBase sx={controlSx} aria-label="แสดงความคิดเห็น" aria-pressed={showComments} onClick={() => setShowComments((value) => !value)} data-testid="evaluation-presentation-comments-button"><ChatBubbleOutlineRoundedIcon fontSize="small" /></ButtonBase>
            </Tooltip>}
          </Stack>
          <Stack direction="row" sx={{ gridColumn: 2, alignItems: 'center' }}>
            {!override && (pageCount > 1 || lastPerson > 0) && <>
              <ButtonBase sx={controlSx} disabled={atStart} onClick={goPrevious} aria-label="หน้าก่อนหน้า" data-testid="evaluation-presentation-previous-button"><ChevronLeftRoundedIcon /></ButtonBase>
              <Box aria-live="polite" sx={{ minWidth: 52, textAlign: 'center', whiteSpace: 'nowrap', fontSize: 17, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{current + 1} / {pageCount}</Box>
              <ButtonBase sx={controlSx} disabled={atEnd} onClick={goNext} aria-label="หน้าถัดไป" data-testid="evaluation-presentation-next-button"><ChevronRightRoundedIcon /></ButtonBase>
            </>}
          </Stack>
          <Tooltip title="ปิด (Esc)">
            <ButtonBase sx={{ ...controlSx, gridColumn: 3, justifySelf: 'end', mr: -1 }} onClick={onClose} aria-label="ปิด" data-testid="evaluation-presentation-close-button"><CloseRoundedIcon /></ButtonBase>
          </Tooltip>
        </Box>
      </Stack>
    </Dialog>
  );
}
