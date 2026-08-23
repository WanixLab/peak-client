/**
 * Shared vocabulary of the form builder: the icon and colour each question type
 * shows in the palette and on its card, plus the id helpers that tie a draft
 * object to its dnd-kit node.
 *
 * Kept apart from the components so the palette, the field card and the section
 * card all read the same table instead of restating it.
 */
import type { BuilderOptionDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import NumbersOutlinedIcon from "@mui/icons-material/NumbersOutlined";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import ShortTextIcon from "@mui/icons-material/ShortText";
import SubjectIcon from "@mui/icons-material/Subject";
import ToggleOnOutlinedIcon from "@mui/icons-material/ToggleOnOutlined";

export const FIELD_ICONS = {
  text: ShortTextIcon,
  textarea: SubjectIcon,
  number: NumbersOutlinedIcon,
  date: CalendarMonthOutlinedIcon,
  datetime: ScheduleOutlinedIcon,
  radio: RadioButtonCheckedIcon,
  checkbox: CheckBoxOutlinedIcon,
  dropdown: FormatListBulletedIcon,
  yes_no: ToggleOnOutlinedIcon,
} satisfies Record<FormFieldType, typeof ShortTextIcon>;

export const FIELD_COLORS: Record<FormFieldType, string> = {
  text: ACCENT.blue,
  textarea: ACCENT.blue,
  number: ACCENT.cyan,
  date: ACCENT.teal,
  datetime: ACCENT.teal,
  radio: ACCENT.violet,
  checkbox: ACCENT.violet,
  dropdown: ACCENT.indigo,
  yes_no: ACCENT.green,
};

export const sectionDndId = (id: string) => `section:${id}`;
export const fieldDndId = (id: string) => `field:${id}`;
export const paletteDndId = (type: FormFieldType) => `palette:${type}`;
export const hasDecimalOptionScore = (options: BuilderOptionDraft[]) =>
  options.some(
    (item) => typeof item.score === "number" && !Number.isInteger(item.score),
  );
