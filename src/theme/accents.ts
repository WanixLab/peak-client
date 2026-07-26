/**
 * Accent colours for KPI tiles, icon badges and status highlights.
 *
 * Kept separate from the MUI theme palette (which only defines the brand
 * primary) so any screen can reach for a small, consistent set of hues that
 * read well in both light and dark mode.
 */
export const ACCENT = {
  violet: '#A855F7',
  blue: '#0EA5E9',
  green: '#22C55E',
  amber: '#FBBF24',
  pink: '#F472B6',
  cyan: '#22D3EE',
  red: '#EF4444',
  indigo: '#6366F1',
  teal: '#14B8A6',
  orange: '#F97316',
  fuchsia: '#D946EF',
  lime: '#84CC16',
  gray: '#9CA3AF',
  slate: '#78716C',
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
