import type { DateFormat, DateRange, PartialDate, RichText, Section, SectionKind } from './types.ts';
import { DEFAULT_SECTION_TITLES } from './types.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatPartialDate(d: PartialDate, fmt: DateFormat): string {
  if (fmt === 'YYYY' || d.month === undefined) return String(d.year);
  if (fmt === 'MM/YYYY') return `${String(d.month).padStart(2, '0')}/${d.year}`;
  return `${MONTHS[d.month - 1] ?? ''} ${d.year}`.trim();
}

/** "Jan 2021 – Present", "2019 – 2023", "Mar 2020". En dash with spaces. */
export function formatDateRange(r: DateRange | undefined, fmt: DateFormat): string {
  if (!r) return '';
  const start = r.start ? formatPartialDate(r.start, fmt) : '';
  const end = r.end === 'present' ? 'Present' : r.end ? formatPartialDate(r.end, fmt) : '';
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end;
}

export function sectionTitle(section: Section): string {
  return section.title?.trim() || DEFAULT_SECTION_TITLES[section.kind as SectionKind];
}

export function richTextToPlain(rt: RichText): string {
  return rt.map((i) => i.text).join('');
}

/** True if a section has any content worth rendering. Empty sections produce no output. */
export function sectionHasContent(section: Section): boolean {
  switch (section.kind) {
    case 'summary':
      return richTextToPlain(section.content).trim().length > 0;
    case 'technicalSkills':
    case 'softSkills':
      return section.groups.some((g) => g.skills.length > 0);
    default:
      return section.items.length > 0;
  }
}
