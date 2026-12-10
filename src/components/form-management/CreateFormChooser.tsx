'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import ViewQuiltOutlinedIcon from '@mui/icons-material/ViewQuiltOutlined';
import Button, { type AppButtonProps } from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';

const CHOICES = [
  {
    key: 'template',
    href: '/form-management/templates',
    title: 'เริ่มจากแม่แบบ',
    description: 'ใช้แม่แบบที่มีคำถามและ Rubric พร้อมแล้ว ระบบคัดลอกเป็นฉบับร่างให้แก้ต่อ',
    Icon: ViewQuiltOutlinedIcon,
    color: ACCENT.violet,
    recommended: true,
  },
  {
    key: 'blank',
    href: '/form-management/builder/add',
    title: 'เริ่มจากฟอร์มว่าง',
    description: 'สร้างคำถามเองทั้งหมดใน Form Builder แล้วค่อยตั้งค่า Rubric และเผยแพร่',
    Icon: NoteAddOutlinedIcon,
    color: ACCENT.blue,
    recommended: false,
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
  const close = () => setOpen(false);
  return (
    <>
      <Button startIcon={AddRoundedIcon} {...buttonProps} data-testid={`${testId}-button`} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={close} fullWidth maxWidth="sm" data-testid={`${testId}-dialog`} sx={{ '& .MuiDialog-paper': { m: { xs: 2, sm: 4 }, width: { xs: 'calc(100% - 32px)', sm: '100%' } } }}>
        <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" spacing={{ xs: 1.25, sm: 1.5 }} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: { xs: 36, sm: 40 }, height: { xs: 36, sm: 40 }, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 2.25, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.1) }}>
              <DescriptionOutlinedIcon />
            </Box>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3, fontSize: { xs: '1.05rem', sm: undefined } }}>สร้างแบบฟอร์มใหม่</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>เลือกวิธีเริ่มต้น แก้ไขรายละเอียดได้ภายหลัง</Typography>
            </Box>
            <Button variant="quiet" color={ACCENT.slate} iconOnly startIcon={CloseRoundedIcon} onClick={close} aria-label="ปิด" data-testid={`${testId}-close-icon-button`} />
          </Stack>
        </DialogTitle>
        <DialogContent sx={{ p: 0 }}>
          <Stack spacing={{ xs: 1.25, sm: 1.5 }} sx={{ p: { xs: 2, sm: 3 } }}>
            {CHOICES.map(({ key, href, title, description, Icon, color, recommended }) => (
              <ButtonBase
                key={key}
                component={Link}
                href={href}
                data-testid={`${testId}-${key}-option`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: { xs: 1.5, sm: 2 },
                  p: { xs: 1.5, sm: 2 },
                  textAlign: 'left',
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'background-color .12s ease, border-color .12s ease',
                  '&:hover, &.Mui-focusVisible': {
                    borderColor: color,
                    bgcolor: alpha(color, 0.05),
                    '& .choice-arrow': { color, transform: 'translateX(2px)' },
                  },
                }}
              >
                <Box sx={{ width: { xs: 40, sm: 48 }, height: { xs: 40, sm: 48 }, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 2.25, color, bgcolor: alpha(color, 0.12) }}>
                  <Icon />
                </Box>
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1, rowGap: 0.5 }}>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>{title}</Typography>
                    {recommended && <Chip size="sm" variant="soft" color={ACCENT.green} label="แนะนำ" />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontSize: { xs: '0.8125rem', sm: undefined } }}>{description}</Typography>
                </Box>
                <ChevronRightRoundedIcon className="choice-arrow" sx={{ flexShrink: 0, color: 'text.disabled', transition: 'transform .12s ease, color .12s ease' }} />
              </ButtonBase>
            ))}
          </Stack>
        </DialogContent>
      </Dialog>
    </>
  );
}
