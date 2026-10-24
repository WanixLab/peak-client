'use client';

import * as React from 'react';
import { Box, Button, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import type { FormDraft } from '@/models';
import FormRenderer from '../renderer/FormRenderer';

interface FormPreviewDrawerProps {
  open: boolean;
  draft: FormDraft;
  onClose: () => void;
}

export default function FormPreviewDrawer({ open, draft, onClose }: FormPreviewDrawerProps) {
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});
  const hasAnswers = Object.keys(formData).length > 0;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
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
                onClick={() => setFormData({})}
                sx={{ color: 'text.secondary', display: { xs: 'none', sm: 'inline-flex' } }}
              >
                เริ่มใหม่
              </Button>
            </Tooltip>
          )}
          <IconButton size="small" onClick={onClose} aria-label="ปิดตัวอย่าง"><CloseIcon fontSize="small" /></IconButton>
        </Stack>

        <FormRenderer
          draft={draft}
          formData={formData}
          onChange={setFormData}
          surfaceProps={{ sx: { flex: 1, overflowY: 'auto' } }}
        />
      </Stack>
    </Drawer>
  );
}
