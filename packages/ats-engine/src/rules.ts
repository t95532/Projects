/**
 * ATS formatting checks (Phase 6, TD-012). Each check explains WHY it matters and HOW to fix it.
 *
 * Honesty rules (owner requirement: never fake ATS scores):
 *  - There is no overall score. Checks are reported one by one.
 *  - Checks describe widely documented parsing behaviour, phrased as risk, not certainty: real systems
 *    differ, and vendors do not publish their parsers.
 *  - Content is never invented: checks only look at what the user wrote.
 */
import type { TemplateDefinition } from '@applymate/layout-engine';
import { sectionTitle, type ResumeDocument, type Section, type SectionKind } from '@applymate/resume-schema';

export type CheckStatus = 'risk' | 'advice' | 'pass';

export type AtsCheck = {
  id: string;
  status: CheckStatus;
  title: string;
  /** Why it matters to applicant tracking systems. */
  why: string;
  /** What to do about it (empty for passes). */
  fix: string;
  /** Where in the resume, when the check is about specific content. */
  where?: string[];
};

/**
 * Headings that parsers commonly map to each section kind. Custom wording outside this list may be read
 * as an unknown section. Lower-case, compared after trimming.
 */
export const RECOGNISED_HEADINGS: Record<SectionKind, readonly string[]> = {
  summary: [
    'summary',
    'professional summary',
    'profile',
    'professional profile',
    'career summary',
    'objective',
    'career objective',
    'about me',
  ],
  experience: [
    'experience',
    'work experience',
    'professional experience',
    'employment history',
    'work history',
    'employment',
    'career history',
    'relevant experience',
    'internships',
    'internship',
  ],
  education: [
    'education',
    'academic background',
    'education and training',
    'academic qualifications',
    'qualifications',
    'educational qualifications',
  ],
  technicalSkills: [
    'skills',
    'technical skills',
    'core skills',
    'key skills',
    'core competencies',
    'competencies',
    'technologies',
    'tools and technologies',
    'it skills',
  ],
  softSkills: ['soft skills', 'skills', 'interpersonal skills', 'key skills', 'core competencies', 'strengths'],
  projects: ['projects', 'academic projects', 'personal projects', 'key projects', 'selected projects'],
  certifications: [
    'certifications',
    'certificates',
    'licenses',
    'licenses and certifications',
    'certifications and licenses',
    'courses',
    'training',
  ],
  achievements: [
    'achievements',
    'accomplishments',
    'awards',
    'honors',
    'honours',
    'awards and achievements',
    'key achievements',
  ],
  languages: ['languages', 'language skills'],
  publications: ['publications', 'research', 'papers', 'research and publications'],
  volunteer: [
    'volunteer experience',
    'volunteering',
    'volunteer work',
    'community service',
    'extracurricular activities',
    'leadership',
  ],
  custom: [],
};

const EMOJI_OR_PICTOGRAPH = /[\p{Extended_Pictographic}\u{1F000}-\u{1FAFF}☀-➿]/u;

function hasContent(s: Section): boolean {
  switch (s.kind) {
    case 'summary':
      return s.content.some((r) => r.text.trim() !== '');
    case 'technicalSkills':
    case 'softSkills':
      return s.groups.some((g) => g.skills.length > 0);
    default:
      return s.items.length > 0;
  }
}

function allText(doc: ResumeDocument): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const b = doc.basics;
  out.push({ where: 'Personal details', text: [b.fullName, b.headline, b.location?.city].filter(Boolean).join(' ') });
  for (const s of doc.sections) {
    if (!s.visible) continue;
    const title = sectionTitle(s);
    out.push({ where: title, text: title });
    out.push({ where: title, text: JSON.stringify(s) });
  }
  return out;
}

export function formattingChecks(doc: ResumeDocument, template: TemplateDefinition): AtsCheck[] {
  const checks: AtsCheck[] = [];
  const visible = doc.sections.filter((s) => s.visible && hasContent(s));
  const kinds = new Set(visible.map((s) => s.kind));

  // ── Layout ──────────────────────────────────────────────────────
  checks.push(
    template.columns === 2
      ? {
          id: 'layout-columns',
          status: 'risk',
          title: 'Two-column layout',
          why: 'Some applicant tracking systems read text line by line across the whole page, which can mix the side column into your experience or lose its order.',
          fix: 'For online applications, choose an ATS-safe template (ATS Standard, ATS Classic or ATS Compact). Keep this design for emailing or printing.',
        }
      : {
          id: 'layout-columns',
          status: 'pass',
          title: 'Single-column layout',
          why: 'A single column is read in the same order by people and by parsers.',
          fix: '',
        },
  );

  // ── Contact details ─────────────────────────────────────────────
  const b = doc.basics;
  checks.push(
    b.fullName.trim() === ''
      ? {
          id: 'contact-name',
          status: 'risk',
          title: 'Name missing',
          why: 'Your name is the first thing a parser looks for to create your candidate record.',
          fix: 'Add your full name in Personal details.',
        }
      : {
          id: 'contact-name',
          status: 'pass',
          title: 'Name present',
          why: 'Your name is the first thing a parser looks for.',
          fix: '',
        },
  );
  checks.push(
    !b.email
      ? {
          id: 'contact-email',
          status: 'risk',
          title: 'No email address',
          why: 'Recruiters and systems use your email to identify you and to contact you.',
          fix: 'Add an email address in Personal details.',
        }
      : {
          id: 'contact-email',
          status: 'pass',
          title: 'Email address present',
          why: 'Systems use it to identify and contact you.',
          fix: '',
        },
  );
  checks.push(
    !b.phone
      ? {
          id: 'contact-phone',
          status: 'advice',
          title: 'No phone number',
          why: 'Many application forms and recruiters expect a phone number; some systems fill it from your resume.',
          fix: 'Add a phone number with the country code, for example +91 98765 43210.',
        }
      : {
          id: 'contact-phone',
          status: 'pass',
          title: 'Phone number present',
          why: 'Some systems fill it into your application from the resume.',
          fix: '',
        },
  );

  // ── Sections ────────────────────────────────────────────────────
  const missing: string[] = [];
  if (!kinds.has('experience') && !kinds.has('projects'))
    missing.push('Work Experience (or Projects, if you are starting out)');
  if (!kinds.has('education')) missing.push('Education');
  if (!kinds.has('technicalSkills') && !kinds.has('softSkills')) missing.push('Skills');
  checks.push(
    missing.length > 0
      ? {
          id: 'sections-core',
          status: 'advice',
          title: 'Core sections missing',
          why: 'Parsers and recruiters look for experience, education and skills; searches by skill only find skills that are written on the resume.',
          fix: `Consider adding: ${missing.join('; ')}.`,
        }
      : {
          id: 'sections-core',
          status: 'pass',
          title: 'Core sections present',
          why: 'Experience, education and skills are where parsers and recruiters look first.',
          fix: '',
        },
  );

  const unusual = visible
    .filter((s) => {
      const heading = sectionTitle(s).trim().toLowerCase();
      return s.kind === 'custom' ? true : !RECOGNISED_HEADINGS[s.kind].includes(heading);
    })
    .map((s) => sectionTitle(s));
  checks.push(
    unusual.length > 0
      ? {
          id: 'headings-standard',
          status: 'advice',
          title: 'Unusual section headings',
          why: 'Parsers recognise sections by familiar headings such as "Work Experience" or "Education". A creative heading may be read as an unknown section.',
          fix: 'Use a standard heading where one fits (clear the section heading to use the default), or keep yours if no standard one applies.',
          where: unusual,
        }
      : {
          id: 'headings-standard',
          status: 'pass',
          title: 'Standard section headings',
          why: 'Familiar headings help parsers sort your content.',
          fix: '',
        },
  );

  // ── Dates ───────────────────────────────────────────────────────
  const undated: string[] = [];
  for (const s of visible) {
    if (s.kind === 'experience') {
      for (const it of s.items) {
        if (!it.dates.start) undated.push(`${sectionTitle(s)}: ${it.role || it.organization || 'an entry'}`);
      }
    } else if (s.kind === 'education') {
      for (const it of s.items) {
        if (!it.dates.start) undated.push(`${sectionTitle(s)}: ${it.qualification || it.institution || 'an entry'}`);
      }
    }
  }
  checks.push(
    undated.length > 0
      ? {
          id: 'dates-present',
          status: 'advice',
          title: 'Entries without dates',
          why: 'Systems calculate years of experience and sort history by date; entries without dates may be ignored or ranked lower.',
          fix: 'Add at least a start year to each job and qualification.',
          where: undated,
        }
      : {
          id: 'dates-present',
          status: 'pass',
          title: 'Jobs and education are dated',
          why: 'Dates let systems calculate your experience.',
          fix: '',
        },
  );

  // ── Characters ──────────────────────────────────────────────────
  const symbols = allText(doc)
    .filter((t) => EMOJI_OR_PICTOGRAPH.test(t.text))
    .map((t) => t.where);
  checks.push(
    symbols.length > 0
      ? {
          id: 'characters-emoji',
          status: 'advice',
          title: 'Emoji or pictographs',
          why: 'Emoji and decorative symbols can come out as boxes or question marks in some systems and can confuse parsing.',
          fix: 'Replace them with words.',
          where: [...new Set(symbols)],
        }
      : {
          id: 'characters-emoji',
          status: 'pass',
          title: 'No emoji or pictographs',
          why: 'Plain text is read reliably.',
          fix: '',
        },
  );

  return checks;
}
