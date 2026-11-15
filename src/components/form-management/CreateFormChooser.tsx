'use client';

import * as React from 'react';
import Link from 'next/link';
import { Avatar, Box, Card, CardActionArea, Dialog, DialogContent, DialogTitle, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
import Button, { type AppButtonProps } from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';

const CHOICES = [
  {
    key: 'template',
    href: '/form-management/templates',
    title: 'เริ่มจากแม่แบบ',
    description: 'เลือกแม่แบบที่มีคำถามและ Rubric อยู่แล้ว แล้วกด “ใช้แม่แบบนี้” ระบบจะคัดลอกเป็นฉบับร่างให้แก้ต่อ',
    Icon: ViewQuiltOutlinedIcon,
    color: ACCENT.violet,
  },
  {
    key: 'blank',
    href: '/form-management/builder/add',
    title: 'เริ่มจากฟอร์มว่าง',
    description: 'สร้างคำถามเองทั้งหมดใน Form Builder จากนั้นตั้งค่า Rubric และเผยแพร่ที่หน้ารายละเอียดแบบฟอร์ม',
    Icon: NoteAddOutlinedIcon,
    color: ACCENT.blue,
  },
];

/**
 * "สร้างแบบฟอร์ม" button — asks how to start (template or blank) instead of
 * always opening a blank builder, so a template is the first thing offered.
 */
export default function CreateFormChooser({ label = 'สร้างแบบฟอร์ม', testId = 'create-form', ...buttonProps }: {
  label?: string;
  /** `data-testid` prefix for Playwright: `-button`, `-dialog`, `-template-option`, `-blank-option`. */
  testId?: string;
} & Omit<AppButtonProps, 'onClick' | 'children'>) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button startIcon={AddRoundedIcon} {...buttonProps} data-testid={`${testId}-button`} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" data-testid={`${testId}-dialog`}>
        <DialogTitle sx={{ fontWeight: 600 }}>สร้างแบบฟอร์มใหม่</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={1.5}>
            {CHOICES.map(({ key, href, title, description, Icon, color }) => (
              <Grid key={href} size={{ xs: 12, sm: 6 }}>
                <Card variant="outlined" sx={{ height: '100%' }}>
                  <CardActionArea component={Link} href={href} data-testid={`${testId}-${key}-option`} sx={{ height: '100%', p: 2 }}>
                    <Stack spacing={1}>
                      <Avatar sx={{ bgcolor: alpha(color, 0.12), color }}><Icon /></Avatar>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{title}</Typography>
                        <Typography variant="body2" color="text.secondary">{description}</Typography>
                      </Box>
                    </Stack>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </DialogContent>
      </Dialog>
    </>
  );
}
