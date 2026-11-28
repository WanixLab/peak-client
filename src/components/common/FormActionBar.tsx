'use client';

import * as React from 'react';
import { Card, Stack, Typography } from '@mui/material';
import { softCard } from '@/theme/surfaces';

/**
 * กล่องปุ่มท้ายหน้าเพิ่ม/แก้ไขข้อมูล แบบเดียวกับหน้า profile/notifications:
 * การ์ดขาว ข้อความสถานะด้านซ้าย (ถ้ามี) และปุ่มการกระทำชิดขวา
 *
 * @example
 * <FormActionBar message={dirty ? 'มีการแก้ไขที่ยังไม่ได้บันทึก' : undefined}>
 *   <Button color={ACCENT.red} ...>ยกเลิก</Button>
 *   <Button color={ACCENT.green} ...>บันทึก</Button>
 * </FormActionBar>
 */
export interface FormActionBarProps {
  /** ปุ่มการกระทำ เรียงจากซ้ายไปขวา (ยกเลิก แล้วบันทึก) */
  children: React.ReactNode;
  /**
   * ข้อความด้านซ้าย เช่น จำนวนรายการที่จะบันทึก หรือมีการแก้ไขที่ยังไม่ได้บันทึก
   * ไม่ส่งจะใช้ข้อความเตือนให้ตรวจสอบก่อนบันทึก ส่ง `null` เพื่อซ่อน
   */
  message?: React.ReactNode;
  /** เน้นข้อความเป็นสีเตือน (เช่น มีการแก้ไขค้างอยู่) */
  warning?: boolean;
  testId?: string;
}

export const FORM_ACTION_DEFAULT_MESSAGE = 'ตรวจสอบข้อมูลให้ครบถ้วนและถูกต้องก่อนกดบันทึก';

export default function FormActionBar({ children, message = FORM_ACTION_DEFAULT_MESSAGE, warning = false, testId }: FormActionBarProps) {
  return (
    <Card sx={[softCard, { px: { xs: 2, sm: 3 }, py: 2 }]} data-testid={testId}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' }, justifyContent: message ? 'space-between' : 'flex-end' }}
      >
        {message && (
          <Typography
            variant="body2"
            sx={{ color: warning ? 'warning.main' : 'text.secondary', fontWeight: warning ? 600 : 400 }}
          >
            {message}
          </Typography>
        )}
        {/* จอเล็ก: แถวละปุ่ม กว้างเต็มกล่อง จอใหญ่: เรียงแถวเดียวชิดขวา */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          useFlexGap
          sx={{
            justifyContent: 'flex-end',
            flexWrap: { sm: 'wrap' },
            // `> button` มี specificity สูงกว่าคลาสของ Button เอง จึงชนะ width: 'auto' ของมัน
            '& > *, & > button, & > * > button': { width: { xs: '100%', sm: 'auto' } },
          }}
        >
          {children}
        </Stack>
      </Stack>
    </Card>
  );
}
