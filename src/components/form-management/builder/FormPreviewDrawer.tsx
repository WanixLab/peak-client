'use client';

import * as React from 'react';
import { Box, Button, Drawer, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import TabletMacRoundedIcon from '@mui/icons-material/TabletMacRounded';
import DesktopWindowsRoundedIcon from '@mui/icons-material/DesktopWindowsRounded';
import type { FormDraft } from '@/models';
import FormRenderer from '../renderer/FormRenderer';
import FormProgressBar from '../renderer/FormProgressBar';
import { answerProgress, progressPercent } from '@/data/myEvaluations';
import Chip from '@/components/common/Chip';
import RubricEvaluatorPanel, { RubricModeNote, draftForRubric, type PreviewRubric } from '../rubric/RubricEvaluatorPanel';
import { uiPx } from '@/lib/fontScale';

/** ขนาดจอสำเร็จรูปสำหรับดูตัวอย่าง (px) */
const DEVICE_PRESETS = [
  { width: 390, label: 'มือถือ', Icon: PhoneIphoneRoundedIcon },
  { width: 768, label: 'แท็บเล็ต', Icon: TabletMacRoundedIcon },
  { width: 1200, label: 'เดสก์ท็อป', Icon: DesktopWindowsRoundedIcon },
] as const;
const MIN_WIDTH = 360;
/** ฟอร์มกว้าง 768 + ขอบซ้ายขวา: เปิดมาแล้วกว้างเท่าที่ผู้ประเมินเห็น */
const DEFAULT_WIDTH = 840;
/** กว้างสุดเท่าหน้าจอ เว้นขอบซ้ายไว้ให้เห็นว่ายังอยู่หน้าเดิม */
const maxWidth = () => (typeof window === 'undefined' ? 1600 : window.innerWidth - 48);
const clampWidth = (width: number) => Math.round(Math.min(maxWidth(), Math.max(MIN_WIDTH, width)));

interface FormPreviewDrawerProps {
  open: boolean;
  draft: FormDraft;
  /** Rubrics of the version — the preview then scores like the evaluator sees it. */
  rubrics?: PreviewRubric[];
  onClose: () => void;
}

export default function FormPreviewDrawer({ open, draft, rubrics = [], onClose }: FormPreviewDrawerProps) {
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});
  const [levels, setLevels] = React.useState<Record<string, string>>({});
  const [rubricId, setRubricId] = React.useState<string | null>(null);
  const rubric = rubrics.find((item) => item.id === rubricId) ?? rubrics[0] ?? null;
  const shownDraft = React.useMemo(() => draftForRubric(draft, rubric), [draft, rubric]);
  const hasAnswers = Object.keys(formData).length > 0 || Object.keys(levels).length > 0;
  const [width, setWidth] = React.useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = React.useState(false);

  // ลากขอบซ้ายเพื่อขยาย/หดความกว้าง — ดูแบบฟอร์มได้หลายขนาดหน้าจอ
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    setResizing(true);
    const move = (e: PointerEvent) => setWidth(clampWidth(window.innerWidth - e.clientX));
    const stop = () => {
      setResizing(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  };
  const activePreset = DEVICE_PRESETS.find((preset) => Math.abs(preset.width - width) <= 4)?.width ?? null;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      data-testid="form-preview-drawer"
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: width },
            maxWidth: '100%',
            overflow: 'visible',
            // ระหว่างลาก ปิด transition และกันข้อความถูกเลือก
            ...(resizing && { transition: 'none', userSelect: 'none' }),
          },
        },
      }}
    >
      {/* ที่จับลากขอบซ้าย (เฉพาะจอ sm ขึ้นไป) */}
      <Tooltip title="ลากเพื่อปรับความกว้าง" placement="left">
        <Box
          role="separator"
          aria-orientation="vertical"
          aria-label="ปรับความกว้างตัวอย่าง"
          data-testid="form-preview-resize-handle"
          onPointerDown={startResize}
          onDoubleClick={() => setWidth(clampWidth(DEFAULT_WIDTH))}
          sx={{
            display: { xs: 'none', sm: 'flex' },
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: -6,
            width: 12,
            zIndex: 10,
            cursor: 'col-resize',
            alignItems: 'center',
            justifyContent: 'center',
            '&::after': {
              content: '""',
              width: 4,
              height: uiPx(48),
              borderRadius: 99,
              bgcolor: resizing ? 'primary.main' : 'divider',
              transition: 'background-color .15s ease',
            },
            '&:hover::after': { bgcolor: 'primary.main' },
          }}
        />
      </Tooltip>
      <Stack sx={{ minHeight: '100%', overflowY: 'auto', height: '100%' }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 5,
            alignItems: 'center',
            px: { xs: 2, sm: 3 },
            height: uiPx(56),
            bgcolor: (theme) => `color-mix(in srgb, ${(theme.vars ?? theme).palette.background.paper} 85%, transparent)`,
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box
            sx={{
              px: 1,
              py: 0.25,
              borderRadius: 99,
              fontSize: 12,
              fontWeight: 500,
              color: 'text.secondary',
              bgcolor: 'action.hover',
            }}
          >
            ตัวอย่าง
          </Box>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, minWidth: 0 }}>
            คำตอบในหน้านี้จะไม่ถูกบันทึก
          </Typography>
          {/* ขนาดจอสำเร็จรูป + ความกว้างปัจจุบัน */}
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', display: { xs: 'none', sm: 'flex' } }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={activePreset}
              onChange={(_, next: number | null) => { if (next) setWidth(clampWidth(next)); }}
              aria-label="ขนาดหน้าจอตัวอย่าง"
            >
              {DEVICE_PRESETS.map(({ width: presetWidth, label, Icon }) => (
                <Tooltip key={presetWidth} title={`${label} ${presetWidth}px`}>
                  <ToggleButton value={presetWidth} aria-label={label} data-testid="form-preview-device-button" sx={{ px: 1, py: 0.5 }}>
                    <Icon sx={{ fontSize: 18 }} />
                  </ToggleButton>
                </Tooltip>
              ))}
            </ToggleButtonGroup>
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 48, fontVariantNumeric: 'tabular-nums' }} data-testid="form-preview-width">
              {width}px
            </Typography>
          </Stack>
          {hasAnswers && (
            <Tooltip title="ล้างคำตอบทั้งหมด">
              <Button
                size="small"
                color="inherit"
                startIcon={<RestartAltRoundedIcon fontSize="small" />}
                data-testid="form-preview-reset-button"
                onClick={() => { setFormData({}); setLevels({}); }}
                sx={{ color: 'text.secondary', display: { xs: 'none', sm: 'inline-flex' } }}
              >
                เริ่มใหม่
              </Button>
            </Tooltip>
          )}
          <IconButton size="small" onClick={onClose} aria-label="ปิดตัวอย่าง" data-testid="form-preview-close-button"><CloseIcon fontSize="small" /></IconButton>
        </Stack>

        <FormRenderer
          draft={shownDraft}
          formData={formData}
          onChange={setFormData}
          showProgress={false}
          beforeForm={<>
            <FormProgressBar percent={progressPercent(answerProgress(shownDraft, formData), false)} />
            {rubric && <Stack spacing={1}>
              {rubrics.length > 1 && (
                <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">ดูตามเกณฑ์</Typography>
                  {rubrics.map((item) => (
                    <Chip
                      key={item.id}
                      label={item.name}
                      variant={item.id === rubric.id ? 'solid' : 'outlined'}
                      data-testid="form-preview-rubric-chip"
                      onClick={() => setRubricId(item.id)}
                    />
                  ))}
                </Stack>
              )}
              <RubricModeNote rubric={rubric} />
            </Stack>}
          </>}
          afterForm={rubric && (
            <RubricEvaluatorPanel
              rubric={rubric}
              draft={shownDraft}
              formData={formData}
              levels={levels}
              onLevelsChange={setLevels}
            />
          )}
          // ระยะบนล่างอยู่ที่เนื้อหาแทนกล่องเลื่อน แถบความคืบหน้าจึงติดขอบบนพอดี
          surfaceProps={{ sx: { flex: 1, overflowY: 'auto', py: { xs: 0, sm: 0 } }, contentSx: { py: { xs: 2, sm: 3 } } }}
        />
      </Stack>
    </Drawer>
  );
}
