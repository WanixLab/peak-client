/**
 * Accent colours for KPI tiles, icon badges and status highlights.
 *
 * Kept separate from the MUI theme palette (which only defines the brand
 * primary) so any screen can reach for a small, consistent set of hues that
 * read well in both light and dark mode.
 */
export const ACCENT = {
  violet: '#7C3AED',
  blue: '#2563EB',
  green: '#16A34A',
  amber: '#F59E0B',
  pink: '#DB2777',
  cyan: '#06B6D4',
  red: '#DC2626',
  indigo: '#4F46E5',
  teal: '#0F766E',
  orange: '#EA580C',
  fuchsia: '#C026D3',
  lime: '#65A30D',
  gray: '#6B7280',
  slate: '#64748B',
} as const;

// ─── โทน Pastel / Soft (นุ่มนวล เหมาะกับ dashboard, การ์ดข้อมูลทั่วไป) ───
export const ACCENT_PASTEL = {
  violet: '#A78BFA',
  blue: '#60A5FA',
  green: '#34D399',
  amber: '#FBBF24',
  pink: '#F472B6',
  cyan: '#22D3EE',
  red: '#F87171',
  indigo: '#818CF8',
} as const;

// ─── โทน Muted / Corporate (หม่นๆ ดูเป็นทางการ เหมาะกับระบบราชการ/มหาวิทยาลัย) ───
export const ACCENT_MUTED = {
  slate: '#475569',
  navy: '#1E3A5F',
  forest: '#3F6212',
  rust: '#9A3412',
  wine: '#831843',
  teal: '#155E63',
  brown: '#78350F',
  charcoal: '#374151',
} as const;

// ─── โทน Vibrant / Bold (จัดจ้าน เหมาะกับ landing page, marketing) ───
export const ACCENT_VIBRANT = {
  violet: '#7C3AED',
  blue: '#0EA5E9',
  green: '#10B981',
  amber: '#F59E0B',
  pink: '#EC4899',
  cyan: '#06B6D4',
  red: '#EF4444',
  fuchsia: '#D946EF',
} as const;

export type AccentColor = (typeof ACCENT)[keyof typeof ACCENT];
