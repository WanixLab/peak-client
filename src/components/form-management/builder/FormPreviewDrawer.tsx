'use client';

import * as React from 'react';
import { Box, Button, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import type { FormDraft } from '@/models';
import FormRenderer from '../renderer/FormRenderer';
import Chip from '@/components/common/Chip';
import RubricEvaluatorPanel, { RubricModeNote, draftForRubric, type PreviewRubric } from '../rubric/RubricEvaluatorPanel';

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

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      data-testid="form-preview-drawer"
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 720, lg: 820 },
          },
        },
      }}
    >
      <Stack sx={{ minHeight: '100%' }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 5,
            alignItems: 'center',
            px: { xs: 2, sm: 3 },
            height: 56,
            bgcolor: (theme) => alpha(theme.palette.background.paper, 0.85),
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
          beforeForm={rubric && (
            <Stack spacing={1}>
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
            </Stack>
          )}
          afterForm={rubric && (
            <RubricEvaluatorPanel
              rubric={rubric}
              draft={shownDraft}
              formData={formData}
              levels={levels}
              onLevelsChange={setLevels}
            />
          )}
          surfaceProps={{ sx: { flex: 1, overflowY: 'auto' } }}
        />
      </Stack>
    </Drawer>
  );
}
