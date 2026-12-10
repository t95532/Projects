/**
 * Resume importer (Phase 6 M4): lines of text from an existing PDF or DOCX → a DRAFT resume plus a report of
 * what needs checking. Deterministic; nothing is invented. Every piece of text in the draft comes from the
 * file, marked `origin: 'imported'` where the model allows it. Text that cannot be placed with confidence is
 * kept, in an "Imported text to review" section, never dropped.
 *
 * Limits (also shown to the user): structure is inferred from common layouts (headings, dates, bullets), so job
 * titles, employers and dates must be checked; formatting, photos and links inside sentences are not imported;
 * scanned PDFs (images of text) have no text to read.
 */
import {
  createResume,
  createSection,
  DEFAULT_SECTION_TITLES,
  newId,
  ResumeDocumentSchema,
  type Bullet,
  type DateRange,
  type PartialDate,
  type ResumeDocument,
  type Section,
  type SectionKind,
  type SectionOf,
} from '@applymate/resume-schema';
import type { ImportLine } from './importSources.ts';

export type ImportReport = {
  found: { name: boolean; email: boolean; phone: boolean };
  sections: { title: string; kind: SectionKind; entries: number }[];
  /** Plain-language points the user should check, most important first. */
  review: string[];
  /** Lines read from the file. */
  lineCount: number;
};
export type ImportResult = { doc: ResumeDocument; report: ImportReport };

export const REVIEW_SECTION_TITLE = 'Imported text to review';

// ── Text helpers ───────────────────────────────────────────────────────

// oxlint-disable-next-line eslint/no-control-regex -- removes control characters the schema rejects
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clip = (s: string, max: number) => {
  const t = s.replace(CONTROL, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max) : t;
};
const BULLET_GLYPH = /^[•●▪◦‣∙○■□➢➤►▸✓✔•‣⁃*–—›»❯➔→-]\s+/u;
/** Separators in contact lines, including the icon characters many templates put before each item. */
const CONTACT_SEP = /\s*[|·•;✉✆☎⌂✎➤◆♦▪●]\s*|\s*(?:📞|📧|🏠|📍|📱|🌐|💼)\s*/u;
const lineText = (l: ImportLine) => l.parts.join(' ');
const SMALL_WORDS = new Set(['and', 'or', 'of', 'in', 'the', 'for', 'to', 'a', 'an']);
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
const bullet = (text: string): Bullet => ({
  id: newId(),
  origin: 'imported',
  content: [{ type: 'text', text: clip(text, 2000) }],
});

// ── Dates ─────────────────────────────────────────────────────────────

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const;
const MONTH_WORD =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_TOKEN = `(?:${MONTH_WORD}\\.?,?\\s+(?:19|20)\\d{2}|(?:0?[1-9]|1[0-2])[/.-](?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const OPEN_END = '(?:present|current|currently|now|till date|to date|ongoing|today)';
const RANGE = new RegExp(`(${DATE_TOKEN})\\s*(?:-|–|—|to|until)\\s*(${DATE_TOKEN}|${OPEN_END})`, 'i');
const SINGLE = new RegExp(`(?<![\\w/])(${DATE_TOKEN})(?![\\w/])`, 'i');

function parseDate(token: string): PartialDate | undefined {
  const t = token.trim().toLowerCase();
  const year = Number(t.match(/(?:19|20)\d{2}/)?.[0]);
  if (!year) return undefined;
  const numeric = t.match(/^(0?[1-9]|1[0-2])[/.-]/);
  if (numeric) return { year, month: Number(numeric[1]) };
  const word = t.match(/^[a-z]+/)?.[0];
  const month = word ? MONTHS.findIndex((m) => word.startsWith(m)) + 1 : 0;
  return month > 0 ? { year, month } : { year };
}

/** Finds a date range (or one date) in the text and returns it with the text that remains. */
function takeDates(s: string): { dates?: DateRange; rest: string } {
  const r = s.match(RANGE);
  if (r) {
    const start = parseDate(r[1] ?? '');
    const endText = r[2] ?? '';
    const end = new RegExp(`^${OPEN_END}$`, 'i').test(endText) ? ('present' as const) : parseDate(endText);
    return { dates: { ...(start ? { start } : {}), ...(end ? { end } : {}) }, rest: s.replace(r[0], ' ') };
  }
  const one = s.match(SINGLE);
  if (one) {
    const d = parseDate(one[1] ?? '');
    if (d) return { dates: { end: d }, rest: s.replace(one[0], ' ') };
  }
  return { rest: s };
}
const tidy = (s: string) =>
  s
    .replace(/\(\s*\)|\[\s*\]/g, ' ') // brackets left empty once the dates are taken out: "Accountant (Jan 2018 – Current)"
    .replace(/\s+/g, ' ')
    .replace(/^[\s,|·•–—-]+|[\s,|·•–—-]+$/g, '')
    .trim();

// ── Headings ──────────────────────────────────────────────────────────

type Kind = SectionKind | 'contact';
const HEADINGS: [Kind, RegExp][] = [
  ['summary', /^(professional |career |personal )?(summary|profile|objective)$|^about( me)?$|^career objective$/],
  [
    'experience',
    /^((work|professional|employment|relevant|industry|career) )?(experience|history)$|^(academic |professional )?(appointments|positions( held)?)$|^employment$|^work history$|^internships?$|^experience (and|&) internships$/,
  ],
  [
    'education',
    /^education( (and|&) training)?$|^(academic|educational) (background|qualifications?)$|^qualifications$/,
  ],
  [
    'technicalSkills',
    /^(technical |key |core |professional |it )?skills( (and|&) (tools|technologies|competencies))?$|^core competencies$|^technologies$|^tools( (and|&) technologies)?$|^tech(nical)? stack$/,
  ],
  ['softSkills', /^(soft|interpersonal|personal) skills$/],
  ['projects', /^((academic|personal|key|selected|notable|side) )?projects$/],
  [
    'certifications',
    /^(licenses (and|&) )?certifications?( (and|&) (courses|training|licenses))?$|^certificates$|^courses$/,
  ],
  ['achievements', /^(awards|honou?rs|achievements|accomplishments)( (and|&) (awards|honou?rs|achievements))?$/],
  ['languages', /^languages?( known| spoken| skills)?$|^language skills$/],
  ['publications', /^publications?( (and|&) (talks|presentations))?$|^papers$/],
  ['volunteer', /^volunteer(ing)?( experience| work)?$|^community (service|involvement)$/],
  ['contact', /^contact( (details|information|info))?$|^personal (details|information)$/],
];
/** Other common section headings: a new (custom) section, never content of the section before. */
const EXTRA_HEADINGS =
  /^(interests|hobbies( (and|&) interests)?|references( available on request)?|activities|extra-?curricular( activities)?|memberships|professional memberships|affiliations|additional information|personal interests|training|courses (and|&) training|leadership)$/;
/** Sections that are lists: text in capitals inside them is an item (IFRS, SQL, ACCA), not a heading. */
const LIST_KINDS = new Set<string>(['technicalSkills', 'softSkills', 'languages', 'certifications']);
/** Sections of entries: a styled sub-heading inside them is an entry's first line, not a new section. */
const ENTRY_KINDS = new Set<string>(['experience', 'education', 'projects', 'volunteer']);
const headingKind = (text: string): Kind | undefined => {
  const t = text
    .toLowerCase()
    .replace(/[:：]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return HEADINGS.find(([, re]) => re.test(t))?.[0];
};

// ── Contact details ───────────────────────────────────────────────────

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{1,5}\)?[\s.-]?){1,5}\d{2,5}/;
/** "Address: Berlin", "Phone ‖ +49 …" (Europass and form-like layouts): the label is not part of the value. */
const CONTACT_LABEL = /^(address|location|city|phone|tel(ephone)?|mobile|cell|e-?mail|website|web)\s*:?\s+/i;
const URL_TOKEN = /^(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;
const LOCATION = /^[\p{L} .'-]{2,}(?:,\s*[\p{L} .'-]{2,}){1,2}$/u;

function linkLabel(url: string): string {
  if (/linkedin\.com/i.test(url)) return 'LinkedIn';
  if (/github\.com/i.test(url)) return 'GitHub';
  if (/gitlab\.com/i.test(url)) return 'GitLab';
  if (/behance\.net/i.test(url)) return 'Behance';
  if (/dribbble\.com/i.test(url)) return 'Dribbble';
  return 'Website';
}

function readContact(text: string, basics: ResumeDocument['basics']) {
  const email = text.match(EMAIL)?.[0];
  if (email && !basics.email) basics.email = clip(email, 254);
  const withoutEmail = text.replace(EMAIL, ' ');
  for (const segment of withoutEmail.split('\n').flatMap((l) => l.split(CONTACT_SEP))) {
    const seg = segment.trim().replace(CONTACT_LABEL, '');
    if (!seg) continue;
    const phone = seg.match(PHONE)?.[0];
    if (phone && !basics.phone && phone.replace(/\D/g, '').length >= 8 && phone.replace(/\D/g, '').length <= 15) {
      basics.phone = clip(phone, 40);
      continue;
    }
    const tokens = seg.split(/\s+/);
    const urls = tokens.filter((t) => URL_TOKEN.test(t) && (t.includes('/') || /^(https?:|www\.)/i.test(t)));
    for (const u of urls) {
      const url = /^https?:\/\//i.test(u) ? u : `https://${u}`;
      if (basics.links.length < 10 && !basics.links.some((l) => l.url === url)) {
        basics.links.push({ id: newId(), label: linkLabel(url), url: clip(url, 2048) });
      }
    }
    if (urls.length) continue;
    if (!basics.location && LOCATION.test(seg) && seg.split(',').length <= 3) {
      const bits = seg.split(',').map((b) => clip(b, 100));
      const [city, second, third] = bits;
      basics.location =
        bits.length === 3
          ? { ...(city ? { city } : {}), ...(second ? { region: second } : {}), ...(third ? { country: third } : {}) }
          : { ...(city ? { city } : {}), ...(second ? { country: second } : {}) };
    }
  }
  // A town on its own beside an email or phone number ("07700 900123 · hannah@example.com · Bristol").
  if (!basics.location) {
    for (const line of text.split('\n')) {
      const phoneDigits = (line.match(PHONE)?.[0] ?? '').replace(/\D/g, '').length;
      if (!EMAIL.test(line) && phoneDigits < 8) continue;
      const town = line
        .replace(EMAIL, ' ')
        .split(CONTACT_SEP)
        .map((s) => s.trim().replace(CONTACT_LABEL, ''))
        .find(
          (s) => /^\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+){0,2}$/u.test(s) && !ROLE_WORDS.test(s) && !ORG_WORDS.test(s),
        );
      if (town) {
        basics.location = { city: clip(town, 100) };
        break;
      }
    }
  }
}

/** A person's name: up to 5 words, letters only, most words capitalised, no sentence full stop. */
const looksLikeName = (s: string) => {
  const words = s.trim().split(/\s+/);
  const capitalised = words.filter((w) => /^\p{Lu}/u.test(w)).length;
  return (
    s.length <= 60 &&
    /^[\p{L}][\p{L} .'-]+$/u.test(s) &&
    !s.trim().endsWith('.') &&
    words.length <= 5 &&
    capitalised >= Math.max(1, words.length - 1)
  );
};

// ── Entry splitting ───────────────────────────────────────────────────

type Block = { header: ImportLine[]; bullets: string[]; extra: ImportLine[] };

/**
 * A description sentence, not a title line: one piece of text (a title line often has a date or place pushed to
 * the right), no label or date range, and either a full stop at the end or mostly lower-case words (titles and
 * names are capitalised: "Savitribai Phule Pune University").
 */
const looksLikeSentence = (l: ImportLine) => {
  const text = lineText(l);
  if (l.parts.length > 1 || LABELLED.test(text) || RANGE.test(text)) return false;
  const words = text.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  const lower = words.filter((w) => /^\p{Ll}/u.test(w)).length;
  return words.length >= 4 && (/[.!?]$/.test(text) || (words.length >= 8 && lower >= words.length * 0.5));
};
/** A place: "Munich", "Round Rock, TX" (not a job title, an organisation or a date). */
const looksLikePlace = (text: string) =>
  (LOCATION.test(text) || /^\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+){0,2}$/u.test(text)) &&
  !ROLE_WORDS.test(text) &&
  !ORG_WORDS.test(text) &&
  !SINGLE.test(text);
/** "Company: …", "Designation: …", "Duration: …" (form-like layouts, common in India). */
const LABELLED =
  /^(company|employer|organi[sz]ation|firm|designation|role|position|job title|title|duration|period|dates?|tenure|location|place)\s*:\s*(.*)$/i;

/** Groups the lines of a section into entries: header lines, then bullet points. */
function entries(lines: ImportLine[]): Block[] {
  const blocks: Block[] = [];
  let cur: Block | undefined;
  for (const l of lines) {
    if (l.bullet) {
      cur ??= { header: [], bullets: [], extra: [] };
      if (!blocks.includes(cur)) blocks.push(cur);
      cur.bullets.push(lineText(l));
      continue;
    }
    const text = lineText(l);
    if (/^(technologies|tech stack|stack|tools|tech)\s*:/i.test(text) && cur) {
      cur.extra.push(l);
      continue;
    }
    // A wrapped description line: the previous point has not ended and this line starts in lower case.
    const lastPoint = cur?.bullets.at(-1);
    if (
      cur &&
      lastPoint !== undefined &&
      !/[.!?;:]$/.test(lastPoint) &&
      /^\p{Ll}/u.test(text) &&
      l.parts.length === 1
    ) {
      cur.bullets[cur.bullets.length - 1] = `${lastPoint} ${text}`;
      continue;
    }
    // A description written without bullet symbols (common in PDFs and Google Docs): a sentence after the
    // entry's first line is a bullet point, not the employer.
    if (cur && cur.header.length > 0 && looksLikeSentence(l)) {
      cur.bullets.push(text);
      continue;
    }
    const hasDate = RANGE.test(text) || SINGLE.test(text);
    const curHasDate = cur?.header.some((h) => RANGE.test(lineText(h)) || SINGLE.test(lineText(h)));
    // A short place line ("Munich") is one more line of the same entry (its location), not a new entry.
    const extraLine = cur?.header.length === 3 && !hasDate && looksLikePlace(text);
    const startNew =
      !cur || cur.bullets.length > 0 || (hasDate && curHasDate) || (cur.header.length >= 3 && !extraLine);
    if (startNew) {
      cur = { header: [], bullets: [], extra: [] };
      blocks.push(cur);
    }
    cur?.header.push(l);
  }
  return blocks;
}

/** Splits "Role at Company", "Role | Company", "Role – Company", "Role, Company". */
function splitPair(s: string): [string, string] | undefined {
  for (const sep of [/\s+at\s+/i, /\s*\|\s*/, /\s+[–—-]\s+/, /\s*,\s+/]) {
    const m = s.split(sep);
    if (m.length >= 2 && m[0] && m.slice(1).join(' ').trim()) return [m[0].trim(), m.slice(1).join(', ').trim()];
  }
  return undefined;
}

/** Header of an entry → its pieces with the dates taken out. */
function headerPieces(header: ImportLine[]) {
  let dates: DateRange | undefined;
  const rows = header.map((l) =>
    l.parts
      .map((p) => {
        const t = takeDates(p);
        if (t.dates && !dates) {
          dates = t.dates;
          return tidy(t.rest);
        }
        return tidy(p);
      })
      .filter((p) => p !== ''),
  );
  return { dates, rows: rows.filter((r) => r.length > 0) };
}

const DEGREE =
  /\b(b\.?\s?e|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|bca|mca|m\.?\s?tech|m\.?\s?e|m\.?\s?sc|m\.?\s?com|mba|pgdm|ph\.?\s?d|diploma|bachelor|master|doctor(ate)?|associate|hsc|ssc|class\s+(x|xii|10|12)(th)?|high school|higher secondary|secondary school|a-?levels?|gcse|b\.?s|m\.?s|bba|llb|llm|mbbs|executive certificate|certificate|b\.?\s?a|b\.?\s?f\.?\s?a|m\.?\s?a|m\.?\s?f\.?\s?a|b\.?\s?eng|m\.?\s?eng|b\.?\s?ed|m\.?\s?ed|laurea|licen(ce|ciatura|tiate)|diplom|magist(er|ra)|baccalaur[a-z]*)\b/i;
/** "BSc Accounting and Finance": a short degree followed directly by the field. */
const DEGREE_THEN_FIELD =
  /^((?:b|m)\.?\s?(?:sc|a|fa|com|eng|ed|tech)\.?|bs|ms|mba|ph\.?\s?d|llb|llm)\s+(?!in\b|of\b)(\p{Lu}.*)$/iu;
const INSTITUTION =
  /universit|universid|college|institute|school|academy|polytechnic|hochschule|[eé]cole|conservato|faculty|\biit\b|\bnit\b|\biim\b/i;
const GRADE = /\b(c?gpa|grade|percentage|first class|distinction|honou?rs|\d+(\.\d+)?\s*%|\d+(\.\d+)?\s*\/\s*\d+)\b/i;

const ROLE_WORDS =
  /\b(engineer|developer|programmer|manager|analyst|designer|nurse|teacher|assistant|representative|executive|specialist|technician|supervisor|accountant|consultant|director|officer|coordinator|lead|head|intern|associate|administrator|architect|scientist|researcher|adviser|advisor|clerk|cashier|driver|operator|agent|editor|writer|lecturer|professor|tutor|instructor|therapist|pharmacist|physician|surgeon|paramedic|technologist|tester|founder|president|chef|cook|receptionist|secretary|auditor|controller|planner|buyer|recruiter|trainee|apprentice|fellow|strategist)s?\b/i;
const ORG_WORDS =
  /\b(inc|llc|llp|ltd|limited|gmbh|ag|plc|corp|corporation|company|co|group|holdings|bank|university|college|school|hospital|clinic|cent(er|re)|institute|studios?|apps|software|technologies|technology|systems|solutions|labs?|logistics|agency|partners|associates|council|ministry|department|foundation|trust|services|consulting|media|health(care)?|cosmetics|retail|telecom|travel|cloud|robotics|distribution|exports?|freight|pvt|private)\b\.?/i;
/** +1 when the text reads like a job title, -1 when it reads like an organisation. */
const roleLike = (s: string) => Number(ROLE_WORDS.test(s)) - Number(ORG_WORDS.test(s));

function experienceItem(b: Block): SectionOf<'experience'>['items'][number] {
  const labelled = labelledItem(b);
  if (labelled) return labelled;
  const { dates, rows } = headerPieces(b.header);
  const [first = [], second = []] = rows;
  let role = first[0] ?? '';
  let organization = second[0] ?? '';
  let location = second[1] ?? first[1];
  if (!organization) {
    const pair = splitPair(role);
    if (pair) [role, organization] = pair;
  }
  // "Company — Role", or a company line above the role (LaTeX templates): swap when the words say so.
  if (organization && roleLike(organization) > roleLike(role)) [role, organization] = [organization, role];
  // "Hillcrest Medical Center, Austin, TX", "Avon Valley Foods | Bristol": the place after the employer's name is
  // its location.
  const placed = organization.match(/^(.+?)(?:,\s+|\s+\|\s+)(\p{Lu}[\p{L} .'-]+(?:,\s*\p{Lu}[\p{L} .'-]*)?)$/u);
  if (!location && placed?.[1] && placed[2] && !ORG_WORDS.test(placed[2]) && !ROLE_WORDS.test(placed[2])) {
    organization = placed[1];
    location = placed[2];
  }
  if (location && (RANGE.test(location) || location === organization)) location = undefined;
  let rest = rows.slice(2).flat();
  // A line of its own with just a place (a table cell beside the employer) is the location.
  const placeLine = rest.find((t) => looksLikePlace(t));
  if (!location && placeLine !== undefined) {
    location = placeLine;
    rest = rest.filter((t) => t !== placeLine);
  }
  const bullets = [...rest, ...b.bullets].slice(0, 30).map(bullet);
  return {
    id: newId(),
    role: clip(role, 200),
    organization: clip(organization, 200),
    ...(location ? { location: clip(location, 200) } : {}),
    dates: dates ?? {},
    bullets,
    ...techs(b),
  };
}

/** An entry written as labelled fields ("Company: …", "Designation: …", "Duration: …"), or undefined. */
function labelledItem(b: Block): SectionOf<'experience'>['items'][number] | undefined {
  const fields = new Map<string, string>();
  for (const l of b.header) {
    const m = lineText(l).match(LABELLED);
    if (m?.[1]) fields.set(m[1].toLowerCase(), (m[2] ?? '').trim());
  }
  const pick = (...keys: string[]) => keys.map((k) => fields.get(k)).find((v) => v !== undefined && v !== '');
  const organization = pick('company', 'employer', 'organisation', 'organization', 'firm');
  const role = pick('designation', 'role', 'position', 'job title', 'title');
  if (!organization && !role) return undefined;
  const dates = takeDates(pick('duration', 'period', 'dates', 'date', 'tenure') ?? '').dates;
  const location = pick('location', 'place');
  const others = b.header.map(lineText).filter((t) => !LABELLED.test(t));
  return {
    id: newId(),
    role: clip(role ?? '', 200),
    organization: clip(organization ?? '', 200),
    ...(location ? { location: clip(location, 200) } : {}),
    dates: dates ?? {},
    bullets: [...others, ...b.bullets].slice(0, 30).map(bullet),
    ...techs(b),
  };
}

function techs(b: Block): { technologies?: string[] } {
  const line = b.extra.map(lineText).find((t) => /^(technologies|tech stack|stack|tools|tech)\s*:/i.test(t));
  if (!line) return {};
  const list = line
    .replace(/^[^:]*:\s*/, '')
    .split(/\s*[,;|]\s*/)
    .map((x) => clip(x, 80))
    .filter(Boolean);
  return list.length ? { technologies: list.slice(0, 50) } : {};
}

function educationItem(b: Block): SectionOf<'education'>['items'][number] {
  const pieces = headerPieces(b.header);
  const { dates } = pieces;
  // A degree and a school in one piece ("BSc Finance, University of York") or side by side ("BCom (Accounting) ‖
  // University of Cape Coast"): each piece becomes its own row, so the school is found wherever it is written.
  // Other pieces of a line (a place, a grade) stay with their row as details.
  const rows: string[][] = [];
  for (const r of pieces.rows) {
    let row: string[] | undefined;
    for (const piece of r) {
      const bits = piece.split(/,\s+|\s+[–—-]\s+|\s*\|\s*/).filter(Boolean);
      if (DEGREE.test(piece) && INSTITUTION.test(piece) && bits.length > 1) {
        // "University of Lyon, Lyon — Licence in Languages": a bit that is neither (the city) is a detail.
        for (const bit of bits) {
          if (row && !DEGREE.test(bit) && !INSTITUTION.test(bit)) row.push(bit);
          else rows.push((row = [bit]));
        }
      } else if (!row || DEGREE.test(piece) || INSTITUTION.test(piece)) rows.push((row = [piece]));
      else row.push(piece);
    }
  }
  const firsts = rows.map((r) => r[0] ?? '');
  let qIndex = firsts.findIndex((t) => DEGREE.test(t) && !INSTITUTION.test(t));
  if (qIndex < 0) qIndex = firsts.findIndex((t) => DEGREE.test(t));
  let iIndex = firsts.findIndex((t, i) => i !== qIndex && INSTITUTION.test(t));
  if (iIndex < 0) iIndex = firsts.findIndex((_, i) => i !== qIndex);
  let qualification = qIndex >= 0 ? (firsts[qIndex] ?? '') : '';
  let field: string | undefined;
  const qm = qualification.match(/^(.{1,40}?)(?:,\s+|\s+in\s+)(.+)$/i);
  const qp = qualification.match(/^(.+?)\s*\(([^)]+)\)$/);
  const qf = qualification.match(DEGREE_THEN_FIELD);
  if (qm?.[1] && qm[2] && DEGREE.test(qm[1])) {
    qualification = qm[1];
    field = qm[2];
  } else if (qp?.[1] && qp[2] && DEGREE.test(qp[1])) {
    qualification = qp[1]; // "BCom (Accounting)"
    field = qp[2];
  } else if (qf?.[1] && qf[2]) {
    qualification = qf[1]; // "BSc Accounting and Finance"
    field = qf[2];
  }
  const institution = iIndex >= 0 ? (firsts[iIndex] ?? '') : '';
  let location: string | undefined;
  let grade: string | undefined;
  for (const extra of rows.flatMap((r) => r.slice(1))) {
    for (const bit of extra.split(/\s*[·|•]\s*/)) {
      if (!grade && GRADE.test(bit)) grade = bit;
      else if (!location && /^[\p{L} .,'-]+$/u.test(bit)) location = bit;
    }
  }
  const leftovers = rows.filter((_, i) => i !== qIndex && i !== iIndex).map((r) => r[0] ?? '');
  return {
    id: newId(),
    institution: clip(institution, 200),
    qualification: clip(qualification, 200),
    ...(field ? { field: clip(field, 200) } : {}),
    ...(location ? { location: clip(location, 200) } : {}),
    dates: dates ?? {},
    ...(grade ? { grade: clip(grade, 60) } : {}),
    bullets: [...leftovers.filter(Boolean), ...b.bullets].slice(0, 30).map(bullet),
  };
}

function projectItem(b: Block): SectionOf<'projects'>['items'][number] {
  const { dates, rows } = headerPieces(b.header);
  // "Name — github.com/x" may arrive as one piece: split off a trailing link.
  const parts = rows.flat().flatMap((p) => {
    const m = p.match(/^(.*?)\s+[—–-]\s+(\S+)$/);
    return m?.[1] && m[2] && URL_TOKEN.test(m[2]) ? [m[1], m[2]] : [p];
  });
  const urlPart = parts.find((p) => URL_TOKEN.test(p.replace(/^[—–-]\s*/, '')));
  const url = urlPart?.replace(/^[—–-]\s*/, '');
  const name = parts.find((p) => p !== urlPart) ?? '';
  const rest = parts.filter((p) => p !== urlPart && p !== name);
  return {
    id: newId(),
    name: clip(name, 200),
    ...(url ? { url: clip(/^https?:\/\//i.test(url) ? url : `https://${url}`, 2048) } : {}),
    ...(dates ? { dates } : {}),
    bullets: [...rest, ...b.bullets].slice(0, 30).map(bullet),
    ...techs(b),
  };
}

/** Spoken languages, to tell "Languages: Italian, English" from "Languages: TypeScript, Go". */
const SPOKEN =
  /^(english|spanish|french|german|italian|portuguese|dutch|swedish|norwegian|danish|finnish|icelandic|polish|czech|slovak|hungarian|romanian|bulgarian|greek|turkish|russian|ukrainian|belarusian|arabic|hebrew|persian|farsi|urdu|hindi|bengali|bangla|punjabi|tamil|telugu|marathi|gujarati|kannada|malayalam|nepali|sinhala|chinese|mandarin|cantonese|japanese|korean|vietnamese|thai|indonesian|malay|filipino|tagalog|swahili|amharic|yoruba|igbo|hausa|zulu|xhosa|afrikaans|catalan|basque|galician|irish|welsh|serbian|croatian|bosnian|slovenian|lithuanian|latvian|estonian|albanian|macedonian|georgian|armenian|azerbaijani|kazakh|uzbek|mongolian|khmer|lao|burmese|somali|(british |american )?sign language)\b/i;
/** Europass-style labels before languages: "Mother tongue ‖ German", "Other languages ‖ English". */
const LANGUAGE_LABEL = /^(mother tongues?|native languages?|first languages?|other languages?)\s*:?\s*/i;

const PROFICIENCY: [RegExp, SectionOf<'languages'>['items'][number]['proficiency']][] = [
  [/native|mother tongue/i, 'native'],
  [/fluent/i, 'fluent'],
  [/professional|proficient/i, 'professional'],
  [/intermediate|conversational/i, 'intermediate'],
  [/basic|beginner|elementary/i, 'basic'],
];

/** Joins lines broken after a hyphen ("github.com/aarav-" + "example"). */
const joinWrapped = (texts: string[]) =>
  texts.reduce<string[]>((acc, t) => {
    const last = acc.at(-1);
    if (last?.endsWith('-')) acc[acc.length - 1] = last + t;
    else acc.push(t);
    return acc;
  }, []);

/** Entries in a section, or skills for skill sections, for the import report. */
const entryCount = (s: Section) =>
  'items' in s ? s.items.length : 'groups' in s ? s.groups.reduce((n, g) => n + g.skills.length, 0) : 1;

/** Text in capitals is a style: "SARA NILSSON" is stored as "Sara Nilsson". */
const caps = (s: string) => (/\p{Ll}/u.test(s) ? s : titleCase(s));

/**
 * A line of contact details only. Everything recognisable as contact details (emails, links, phone numbers,
 * labels) is taken out; the line counts as contact details if nothing is left but separators or a place. So
 * "Head Chef, Lakeshore Trattoria, Chicago, IL" or "EXPERIENCE +1 312 555 0176" is never dropped because part of it
 * looks like contact details.
 */
function contactOnly(t: string): boolean {
  const rest = t
    .replace(new RegExp(EMAIL.source, 'gi'), ' ')
    .split(/\s+/)
    .filter((w) => !(URL_TOKEN.test(w) && (w.includes('/') || /^(https?:|www\.)/i.test(w))))
    .join(' ')
    .replace(new RegExp(PHONE.source, 'g'), (m) => {
      const digits = m.replace(/\D/g, '').length;
      return digits >= 8 && digits <= 15 ? ' ' : m;
    })
    .split(CONTACT_SEP)
    .map((seg) => tidy(seg.replace(CONTACT_LABEL, '')))
    .filter(Boolean);
  return rest.every((seg) => LOCATION.test(seg) && !ROLE_WORDS.test(seg) && !ORG_WORDS.test(seg));
}

// ── Main ──────────────────────────────────────────────────────────────

export function importResumeFromLines(input: ImportLine[], opts: { title: string; now?: Date }): ImportResult {
  // 1. Bullets, and wrapped bullet lines joined back to their bullet.
  const lines: ImportLine[] = [];
  for (const raw of input) {
    const l: ImportLine = { ...raw, parts: raw.parts.map((p) => p.replace(CONTROL, '').trim()).filter(Boolean) };
    if (l.parts.length === 0) continue;
    // The document's label ("Curriculum Vitae", "Resume") is not the person's content.
    if (/^(curriculum vitae|r[eé]sum[eé]|cv)$/i.test(lineText(l))) continue;
    const first = l.parts[0] ?? '';
    if (BULLET_GLYPH.test(first)) {
      l.bullet = true;
      l.parts[0] = first.replace(BULLET_GLYPH, '');
    }
    const prev = lines.at(-1);
    const continuesBullet =
      prev?.bullet &&
      !l.bullet &&
      l.parts.length === 1 &&
      l.x !== undefined &&
      prev.x !== undefined &&
      l.x > prev.x + 1 &&
      l.x <= prev.x + 24 && // a wrapped bullet is indented a little; a sidebar starts far to the right
      l.page === prev.page;
    if (prev && continuesBullet) {
      prev.parts = [`${lineText(prev)} ${lineText(l)}`];
      continue;
    }
    lines.push(l);
  }

  // 2. Body text size (the most common), the name (largest text near the top, or the DOCX title).
  const sizes = new Map<number, number>();
  for (const l of lines)
    if (l.size) sizes.set(Math.round(l.size * 2) / 2, (sizes.get(Math.round(l.size * 2) / 2) ?? 0) + 1);
  const bodySize = [...sizes.entries()].toSorted((a, b) => b[1] - a[1])[0]?.[0];
  const firstPage = lines.filter((l) => (l.page ?? 1) === 1);
  const byTitle = lines.findIndex((l) => l.title && looksLikeName(lineText(l)));
  const maxSize = Math.max(0, ...firstPage.map((l) => l.size ?? 0));
  const bySize =
    bodySize && maxSize > bodySize + 2
      ? lines.findIndex((l) => l.size === maxSize && (l.page ?? 1) === 1 && looksLikeName(lineText(l)))
      : -1;
  // Only before the first section heading: a job title under "Experience" is not the person's name.
  const firstHeading = lines.findIndex((l) => {
    const k = headingKind(lineText(l));
    return k !== undefined && k !== 'contact';
  });
  const byFirst = lines
    .slice(0, firstHeading >= 0 ? Math.min(5, firstHeading) : 5)
    .findIndex((l) => looksLikeName(lineText(l)) && !headingKind(lineText(l)));
  // A banner with the name and the job title: "SARA NILSSON — UX RESEARCHER".
  const banner = (l: ImportLine) => {
    const m = lineText(l).match(/^(.+?)\s+[—–|]\s+(.+)$/);
    return m?.[1] && m[2] && looksLikeName(m[1]) && m[2].split(/\s+/).length <= 6 && !/\d|@/.test(m[2])
      ? { name: m[1], headline: m[2] }
      : undefined;
  };
  const byBanner = lines.slice(0, 3).findIndex((l) => banner(l) !== undefined);
  const nameIndex = byTitle >= 0 ? byTitle : bySize >= 0 ? bySize : byFirst;

  const doc = createResume({ title: opts.title, ...(opts.now ? { now: opts.now } : {}) });
  doc.sections = [];
  const basics = doc.basics;
  const consumed = new Set<number>();
  const fromBanner = nameIndex < 0 && byBanner >= 0 ? banner(lines[byBanner] ?? { parts: [] }) : undefined;
  if (fromBanner) {
    basics.fullName = clip(caps(fromBanner.name), 100);
    basics.headline = clip(caps(fromBanner.headline), 200);
    consumed.add(byBanner);
  } else if (nameIndex >= 0) {
    const name = lineText(lines[nameIndex] ?? { parts: [] });
    // A name written in capitals is a style: "RAVI KUMAR" is stored as "Ravi Kumar".
    basics.fullName = clip(/\p{Ll}/u.test(name) ? name : titleCase(name), 100);
    consumed.add(nameIndex);
    const next = lines[nameIndex + 1];
    const nextText = next ? lineText(next) : '';
    if (
      next &&
      !next.bullet &&
      !headingKind(nextText) &&
      nextText.length <= 120 &&
      !EMAIL.test(nextText) &&
      !/\d{4,}/.test(nextText) &&
      !nextText.includes('|') &&
      // "Lyon, France" under the name is a place, not a headline ("Software Engineer, Backend" is a headline).
      !(LOCATION.test(nextText) && !ROLE_WORDS.test(nextText))
    ) {
      basics.headline = clip(nextText, 200);
      consumed.add(nameIndex + 1);
    }
  }

  // 3. Headings split the rest into sections; text before the first heading is contact details.
  const isHeading = (l: ImportLine, inside: string): Kind | 'other' | undefined => {
    const text = lineText(l);
    if (l.bullet || l.parts.length > 1 || text.length > 50 || /[.!?]$/.test(text)) return undefined;
    const known = headingKind(text);
    if (known) return known;
    if (
      EXTRA_HEADINGS.test(
        text
          .toLowerCase()
          .replace(/[:：]\s*$/, '')
          .trim(),
      )
    )
      return 'other';
    const words = text.replace(/[:：]$/, '').split(/\s+/);
    if (words.length > 4 || /\d/.test(text) || EMAIL.test(text)) return undefined;
    // A styled sub-heading inside a section of entries is the entry's first line (Google Docs: the school's name in
    // "Heading 2" under Education).
    if (l.heading) return ENTRY_KINDS.has(inside) ? undefined : 'other';
    if (bodySize && l.size && l.size >= bodySize + 0.75) return 'other';
    // Capitals alone mark a heading, except inside a list, where they are items: IFRS, SQL, ACCA.
    if (/^[\p{Lu}\s&/-]{4,}:?$/u.test(text) && !LIST_KINDS.has(inside)) return 'other';
    return undefined;
  };

  type Group = { kind: Kind | 'other' | 'preamble'; title: string; lines: ImportLine[]; x?: number };
  const preamble: Group = { kind: 'preamble', title: '', lines: [] };
  const groups: Group[] = [preamble];
  let current = preamble;
  let lastPage = lines[0]?.page;
  lines.forEach((l, i) => {
    if (consumed.has(i)) return;
    const h = isHeading(l, current.kind);
    if (h) {
      current = {
        kind: h,
        title: lineText(l).replace(/[:：]\s*$/, ''),
        lines: [],
        ...(l.x === undefined ? {} : { x: l.x }),
      };
      groups.push(current);
    } else {
      // Two-column PDFs: page 1 may end with the sidebar while page 2 continues the main column without a
      // heading. On a new page, text goes back to the latest section that started at the same left edge.
      if (l.page !== lastPage && l.x !== undefined && current.x !== undefined && Math.abs(current.x - l.x) > 24) {
        current = groups.findLast((g) => g.x !== undefined && Math.abs(g.x - (l.x ?? 0)) <= 24) ?? current;
      }
      current.lines.push(l);
    }
    lastPage = l.page;
  });

  // Contact: the preamble and any "Contact" section. A line ending in "-" continues on the next line
  // ("github.com/aarav-" + "example"), so those are joined first.
  const contactLines = joinWrapped(
    groups.filter((g) => g.kind === 'preamble' || g.kind === 'contact').flatMap((g) => g.lines.map(lineText)),
  );
  readContact(contactLines.join('\n'), basics);

  // 4. Sections.
  const review: string[] = [];
  /** Spoken languages listed under Skills ("Languages: Italian, English"), moved to a Languages section. */
  const spokenLanguages: string[] = [];
  // Text before the first heading that is not contact details is kept for review.
  const unplaced = joinWrapped(groups[0]?.lines.map(lineText) ?? []).filter((t) => !contactOnly(t));

  for (const g of groups.slice(1)) {
    if (g.kind === 'contact') continue;
    if (g.lines.length === 0) continue;
    const kind: SectionKind = g.kind === 'other' || g.kind === 'preamble' ? 'custom' : g.kind;
    // Headings in capitals are a style, not the name: "WORK EXPERIENCE" becomes "Work Experience".
    const shown = /\p{Ll}/u.test(g.title) ? g.title : titleCase(g.title);
    const section = createSection(kind, clip(shown, 80) || REVIEW_SECTION_TITLE);
    if (section.kind !== 'custom' && shown.toLowerCase() !== DEFAULT_SECTION_TITLES[section.kind].toLowerCase()) {
      section.title = clip(shown, 80);
    }
    fill(section, g.lines);
    doc.sections.push(section);
  }
  if (spokenLanguages.length) {
    let languages = doc.sections.find((s): s is SectionOf<'languages'> => s.kind === 'languages');
    if (!languages) {
      const created = createSection('languages');
      if (created.kind === 'languages') {
        languages = created;
        doc.sections.push(created);
      }
    }
    if (languages) {
      for (const language of spokenLanguages) {
        if (languages.items.length < 50) languages.items.push({ id: newId(), language: clip(language, 60) });
      }
    }
  }
  if (unplaced.length) {
    const s = createSection('custom', REVIEW_SECTION_TITLE);
    if (s.kind === 'custom') s.items.push({ id: newId(), bullets: unplaced.slice(0, 30).map(bullet) });
    doc.sections.unshift(s);
  }
  doc.sections = doc.sections.slice(0, 30);

  // 5. Report.
  const datedItems: { dates: DateRange }[] = [];
  for (const s of doc.sections) {
    if (s.kind === 'experience' || s.kind === 'education' || s.kind === 'volunteer') datedItems.push(...s.items);
  }
  const undated = datedItems.filter((it) => !it.dates.start && !it.dates.end).length;
  if (!basics.fullName) review.push('No name was found. Add it under Personal details.');
  if (!basics.email) review.push('No email address was found.');
  if (!basics.phone) review.push('No phone number was found.');
  if (doc.sections.some((s) => s.kind === 'experience' && s.items.length > 0)) {
    review.push('Check each job title and employer: resumes order them differently, so they may be swapped.');
  }
  if (undated > 0)
    review.push(`${undated} ${undated === 1 ? 'entry has' : 'entries have'} no dates that could be read.`);
  if (doc.sections.some((s) => s.kind === 'custom' && s.title === REVIEW_SECTION_TITLE)) {
    review.push(`Some text could not be placed. It is kept in “${REVIEW_SECTION_TITLE}”: move it or delete it.`);
  }
  review.push('Bold text, links inside sentences and photos are not imported.');

  const result = ResumeDocumentSchema.parse(doc); // a bug here must fail loudly, never save bad data
  return {
    doc: result,
    report: {
      found: { name: Boolean(basics.fullName), email: Boolean(basics.email), phone: Boolean(basics.phone) },
      sections: result.sections.map((s) => ({
        title: s.title ?? DEFAULT_SECTION_TITLES[s.kind],
        kind: s.kind,
        entries: entryCount(s),
      })),
      review,
      lineCount: input.length,
    },
  };

  /**
   * Lists (skills, languages) wrap in PDFs: "Data governance, Data" + "contracts, FinOps". A line continues the
   * previous one when it starts in lower case or with "(", or the previous line ends with a comma.
   */
  function joinWrappedList(ls: ImportLine[]): ImportLine[] {
    const out: ImportLine[] = [];
    for (const l of ls) {
      const prev = out.at(-1);
      const text = lineText(l);
      const label = l.parts.length > 1 && (l.parts[0] ?? '').endsWith(':');
      if (prev && !label && (/^[\p{Ll}(]/u.test(text) || /([,;&–—-]|\band|\bof)$/u.test(lineText(prev)))) {
        const last = prev.parts.length - 1;
        prev.parts[last] = `${prev.parts[last] ?? ''} ${text}`;
      } else out.push({ ...l, parts: [...l.parts] });
    }
    return out;
  }

  function fill(section: Section, lines0: ImportLine[]) {
    const ls = [
      'technicalSkills',
      'softSkills',
      'languages',
      'certifications',
      'achievements',
      'publications',
    ].includes(section.kind)
      ? joinWrappedList(lines0)
      : lines0;
    switch (section.kind) {
      case 'summary':
        section.origin = 'imported';
        section.content = [{ type: 'text', text: clip(ls.map(lineText).join(' '), 2000) }];
        return;
      case 'technicalSkills':
      case 'softSkills':
        for (const l of ls) {
          // "Languages: Italian, English" under Skills: spoken languages belong in Languages. Programming
          // languages ("Languages: TypeScript, Go") stay here.
          const listed = lineText(l).match(/^languages?\s*:\s*(.+)$/i)?.[1];
          if (listed) {
            const items = listed.split(/\s*[,;|•·]\s*/).filter(Boolean);
            if (items.filter((x) => SPOKEN.test(x)).length * 2 > items.length) {
              spokenLanguages.push(...items);
              continue;
            }
          }
          let name: string | undefined;
          let rest = l.parts;
          if (l.parts.length > 1 && (l.parts[0] ?? '').endsWith(':')) {
            name = (l.parts[0] ?? '').slice(0, -1);
            rest = l.parts.slice(1);
          } else {
            const m = lineText(l).match(/^([^:,]{1,40}):\s*(.+)$/);
            if (m?.[1] && m[2]) {
              name = m[1];
              rest = [m[2]];
            }
          }
          const skills = rest
            .join(', ')
            .split(/\s*[,;|•·]\s*/)
            .map((x) => clip(x, 80))
            .filter(Boolean);
          // One skill per line (a list or a table): one group, not a group per skill.
          const previous = section.groups.at(-1);
          if (skills.length && !name && previous && previous.name === undefined && previous.skills.length < 100) {
            previous.skills.push(...skills.slice(0, 100 - previous.skills.length));
          } else if (skills.length && section.groups.length < 30) {
            section.groups.push({
              id: newId(),
              ...(name ? { name: clip(name, 80) } : {}),
              skills: skills.slice(0, 100),
            });
          }
        }
        return;
      case 'languages':
        for (const raw of ls
          .map((l) => {
            const t = lineText(l);
            const label = t.match(LANGUAGE_LABEL)?.[1];
            if (!label) return t;
            const rest = t.replace(LANGUAGE_LABEL, '');
            // "Mother tongue: German" → "German (native)", so the level is kept.
            return /mother|native|first/i.test(label)
              ? rest
                  .split(/\s*[,;]\s*/)
                  .map((x) => `${x} (native)`)
                  .join(', ')
              : rest;
          })
          .join(', ')
          .split(/\s*[,;|•·]\s*(?![^(]*\))/)) {
          const m = raw.match(/^(.+?)\s*(?:\((.+)\)|[-–:]\s*(.+))?$/);
          const language = clip(m?.[1] ?? raw, 60);
          const level = m?.[2] ?? m?.[3] ?? '';
          const proficiency = PROFICIENCY.find(([re]) => re.test(level))?.[1];
          if (language && section.items.length < 50) {
            section.items.push({ id: newId(), language, ...(proficiency ? { proficiency } : {}) });
          }
        }
        return;
      case 'experience':
      case 'volunteer': {
        const items = entries(ls).map(experienceItem);
        if (section.kind === 'experience') section.items = items.slice(0, 50);
        else
          section.items = items
            .slice(0, 50)
            .map(({ id, role, organization, dates, bullets }) => ({ id, role, organization, dates, bullets }));
        return;
      }
      case 'education':
        section.items = entries(ls).map(educationItem).slice(0, 50);
        return;
      case 'projects':
        section.items = entries(ls).map(projectItem).slice(0, 50);
        return;
      case 'certifications':
        for (const l0 of ls) {
          // A list on one line ("AWS Certified Developer, Azure Fundamentals, PMP"): one certificate each. Only with
          // at least three short pieces, so "PMP, Project Management Institute" (certificate and issuer) stays whole.
          const pieces =
            l0.parts.length === 1
              ? lineText(l0)
                  .split(/\s*[,;]\s*/)
                  .filter(Boolean)
              : [];
          const isList =
            pieces.length >= 3 && pieces.every((x) => x.split(/\s+/).length <= 5) && !SINGLE.test(lineText(l0));
          for (const l of isList ? pieces.map((x) => ({ ...l0, parts: [x] })) : [l0]) {
            const { dates, rows } = headerPieces([l]);
            const [name = '', issuer] = rows[0] ?? [];
            if (name && section.items.length < 50) {
              const date = dates?.end ?? dates?.start;
              section.items.push({
                id: newId(),
                name: clip(name, 200),
                ...(issuer && !URL_TOKEN.test(issuer) ? { issuer: clip(issuer, 200) } : {}),
                ...(date && date !== 'present' ? { date } : {}),
              });
            }
          }
        }
        return;
      case 'achievements':
      case 'publications':
        for (const l of ls) {
          const { dates, rows } = headerPieces([l]);
          const title = rows[0]?.join(' — ') ?? '';
          const date = dates?.end ?? dates?.start;
          if (!title || section.items.length >= 50) continue;
          const common = { id: newId(), ...(date && date !== 'present' ? { date } : {}) };
          if (section.kind === 'achievements') section.items.push({ ...common, title: clip(title, 200) });
          else section.items.push({ ...common, title: clip(title, 300) });
        }
        return;
      case 'custom':
        section.items.push({ id: newId(), bullets: ls.map(lineText).slice(0, 30).map(bullet) });
        return;
    }
  }
}
