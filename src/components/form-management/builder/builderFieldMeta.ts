/**
 * Shared vocabulary of the form builder: the icon and colour each question type
 * shows in the palette and on its card, plus the id helpers that tie a draft
 * object to its dnd-kit node.
 *
 * Kept apart from the components so the palette, the field card and the section
 * card all read the same table instead of restating it.
 */
import type { SectionTemplateId } from "@/components/form-management/builder/formBuilder";
import type { BuilderOptionDraft, FormFieldType } from "@/models";
import { ACCENT } from "@/theme/accents";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import ArrowDropDownCircleOutlinedIcon from "@mui/icons-material/ArrowDropDownCircleOutlined";
import LeaderboardOutlinedIcon from "@mui/icons-material/LeaderboardOutlined";
import LinearScaleRoundedIcon from "@mui/icons-material/LinearScaleRounded";
import SentimentSatisfiedAltOutlinedIcon from "@mui/icons-material/SentimentSatisfiedAltOutlined";
import NumbersOutlinedIcon from "@mui/icons-material/NumbersOutlined";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import ShortTextIcon from "@mui/icons-material/ShortText";
import StarOutlineRoundedIcon from "@mui/icons-material/StarOutlineRounded";
import ThumbsUpDownOutlinedIcon from "@mui/icons-material/ThumbsUpDownOutlined";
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
  dropdown: ArrowDropDownCircleOutlinedIcon,
  yes_no: ToggleOnOutlinedIcon,
  rating_scale: LeaderboardOutlinedIcon,
  likert: ThumbsUpDownOutlinedIcon,
  emoji: SentimentSatisfiedAltOutlinedIcon,
  star_rating: StarOutlineRoundedIcon,
  linear_scale: LinearScaleRoundedIcon,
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
  rating_scale: ACCENT.amber,
  likert: ACCENT.pink,
  emoji: ACCENT.orange,
  star_rating: ACCENT.amber,
  linear_scale: ACCENT.cyan,
};

/** Icon and colour of each ready-made section set in the builder sidebar. */
export const SECTION_TEMPLATE_STYLE = {
  team_cycle: { icon: GroupsOutlinedIcon, color: ACCENT.violet },
  performance: { icon: TrendingUpRoundedIcon, color: ACCENT.green },
  competency: { icon: PsychologyOutlinedIcon, color: ACCENT.blue },
} satisfies Record<SectionTemplateId, { icon: typeof ShortTextIcon; color: string }>;

export const sectionDndId = (id: string) => `section:${id}`;
export const fieldDndId = (id: string) => `field:${id}`;
export const paletteDndId = (type: FormFieldType) => `palette:${type}`;
export const hasDecimalOptionScore = (options: BuilderOptionDraft[]) =>
  options.some(
    (item) => typeof item.score === "number" && !Number.isInteger(item.score),
  );
