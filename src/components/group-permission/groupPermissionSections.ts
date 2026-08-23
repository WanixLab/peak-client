/**
 * Which section accordions the group-permission form starts with open.
 *
 * Shared by the add and edit pages so both open on the same panel — flip a
 * value here to change the default without touching either page or the section
 * components (expansion is controlled by the page, see `SectionAccordion`).
 */
export const SECTION_OPEN = {
  info: true,
  menu: false,
  members: false,
  scope: false,
};

export type SectionId = keyof typeof SECTION_OPEN;
