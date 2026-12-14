import type { FormRendererStyles } from './FormRenderer';

/** พื้นช่องคำตอบ: อ่อนกว่า action.hover ของธีม และปรับตามโหมดสว่าง/มืดเอง */
export const ANSWER_FILL = 'color-mix(in srgb, var(--mui-palette-action-hover) 60%, transparent)';

// `&&` ให้ชนะสีพื้นและขอบที่ widget กำหนดเอง
const fill = {
  '&& .peak-rich-text-box': { bgcolor: ANSWER_FILL },
  '&& .MuiOutlinedInput-root': { bgcolor: ANSWER_FILL },
};

/** หน้าดูผล: ช่องคำตอบแบบข้อความ/ตัวเลข/ตัวเลือก ไม่มีขอบ พื้นเทาอ่อน ให้อ่านง่าย */
export const ANSWER_VIEW_STYLES: FormRendererStyles = {
  question: {
    ...fill,
    '&& .peak-rich-text-box': { border: 0, bgcolor: ANSWER_FILL },
    '&& .MuiOutlinedInput-notchedOutline': { border: 0 },
  },
};

/** หน้ากรอก: หน้าตาเดียวกับหน้าดูผล แต่ขอบยังขึ้นเมื่อกำลังพิมพ์หรือกรอกผิด */
export const ANSWER_INPUT_STYLES: FormRendererStyles = {
  question: {
    ...fill,
    '&& .peak-rich-text-box:not(:focus-within):not([data-invalid])': { borderColor: 'transparent' },
    '&& .MuiOutlinedInput-root:not(.Mui-focused):not(.Mui-error) .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  },
};
