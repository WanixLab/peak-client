'use client';

import * as React from 'react';
import { Box, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import type { FormDraft } from '@/models';
import FormRenderer from '../renderer/FormRenderer';

interface FormPreviewDrawerProps {
  open: boolean;
  draft: FormDraft;
  onClose: () => void;
}

export default function FormPreviewDrawer({ open, draft, onClose }: FormPreviewDrawerProps) {
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 760, lg: 900 },
            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.018),
          },
        },
      }}
    >
      <Stack sx={{ minHeight: '100%' }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 5,
            alignItems: 'center',
            px: { xs: 2, sm: 3 },
            py: 1.5,
            bgcolor: (theme) => alpha(theme.palette.background.paper, 0.94),
            backdropFilter: 'blur(14px)',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box
            sx={(theme) => ({
              width: 40,
              height: 40,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 2,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main',
            })}
          >
            <FactCheckOutlinedIcon />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>ตัวอย่างแบบฟอร์มสำหรับผู้ประเมิน</Typography>
            <Typography variant="caption" color="text.secondary">หน้าตาเดียวกับแบบฟอร์มที่ผู้ประเมินจะได้รับ</Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="ปิดตัวอย่าง"><CloseIcon /></IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 1.5, sm: 3 } }}>
          <Box sx={{ maxWidth: 820, mx: 'auto' }}>
            <FormRenderer draft={draft} formData={formData} onChange={setFormData} />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', py: 2.5, textAlign: 'center' }}>
              โหมดทดลองกรอก — คำตอบในหน้านี้จะไม่ถูกบันทึก
            </Typography>
          </Box>
        </Box>
      </Stack>
    </Drawer>
  );
}
