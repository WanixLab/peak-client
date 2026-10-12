import { ACCENT } from "./accents";

/** Shared, stable accents for user types across the application. */
const USER_TYPE_COLORS = [
  ACCENT.blue,
  ACCENT.violet,
  ACCENT.cyan,
  ACCENT.pink,
  ACCENT.amber,
  ACCENT.teal,
  ACCENT.indigo,
] as const;

/** Explicit assignments prevent collisions between the application's known types. */
const USER_TYPE_COLOR_BY_CODE: Record<string, string> = {
  STUDENT: ACCENT.blue,
  TEACHER: ACCENT.violet,
  STAFF: ACCENT.cyan,
  ADMIN: ACCENT.pink,
  ADVISOR: ACCENT.amber,
  SYSTEM_MANAGER: ACCENT.teal,
};

export function userTypeColor(code?: string | null): string {
  const normalizedCode = code?.trim().toUpperCase() ?? "";
  if (!normalizedCode) return USER_TYPE_COLORS[0];
  const knownColor = USER_TYPE_COLOR_BY_CODE[normalizedCode];
  if (knownColor) return knownColor;

  // Unknown backend types still receive a stable, distinct color when possible.
  const knownCodes = Object.keys(USER_TYPE_COLOR_BY_CODE);
  const hash = [...normalizedCode].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0,
  );
  const start = hash % USER_TYPE_COLORS.length;
  for (let offset = 0; offset < USER_TYPE_COLORS.length; offset += 1) {
    const candidate =
      USER_TYPE_COLORS[(start + offset) % USER_TYPE_COLORS.length];
    if (
      !knownCodes.some(
        (knownCode) => USER_TYPE_COLOR_BY_CODE[knownCode] === candidate,
      )
    ) {
      return candidate;
    }
  }
  return USER_TYPE_COLORS[start];
}
