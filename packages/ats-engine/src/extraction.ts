/**
 * Extraction round-trip (Phase 6, TD-012): compares the text a parser gets from the REAL exported PDF with
 * the content the resume should contain. The caller extracts the text (pdf.js in the app and tests); this
 * module is pure so it can be tested on real files and run anywhere.
 *
 * Reported as separate measures, each with a plain explanation. There is no combined score.
 */
import { blocksToPlainText, type LayoutDocument } from '@applymate/layout-engine';
import type { ResumeDocument } from '@applymate/resume-schema';

export type MeasureStatus = 'good' | 'check' | 'problem';

export type ExtractionMeasure = {
  id: 'text-recovered' | 'reading-order' | 'headings-found' | 'contact-found';
  status: MeasureStatus;
  title: string;
  /** e.g. "41 of 42 lines" (facts, not a score). */
  detail: string;
  explanation: string;
  /** Lines that were not found or were out of order (at most 10). */
  examples: string[];
};

/** Lower-case, all whitespace removed: tolerant of line wrapping and spacing in extracted text. */
export const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /\+?\d[\d\s().-]{6,}\d/;

export type ExtractionReport = { measures: ExtractionMeasure[]; expectedLines: number };

/**
 * @param layout the layout the PDF was made from (expected content, in reading order)
 * @param extractedText the PDF's text as a parser reads it, page by page in content order
 */
export function analyzeExtraction(
  doc: ResumeDocument,
  layout: LayoutDocument,
  extractedText: string,
): ExtractionReport {
  const hay = squash(extractedText);
  // Reading order a single-flow parser would produce: main column, then the side column.
  const expected = [
    ...blocksToPlainText(layout.body),
    ...(layout.sidebar ? blocksToPlainText(layout.sidebar.blocks) : []),
  ]
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // Text recovered: a line counts if it appears anywhere in the extracted text.
  const found = expected.filter((l) => hay.includes(squash(l)));
  const missing = expected.filter((l) => !hay.includes(squash(l)));

  // Reading order: look for each line AFTER the previous match. A line is out of order only if it exists solely
  // earlier in the text. (Matching first occurrences would misfire on text that legitimately repeats, such as a
  // "Languages" heading after "Languages: Java" in a skills list, or the same bullet under two jobs.)
  let cursor = 0;
  let inOrder = 0;
  const outOfOrder: string[] = [];
  for (const line of found) {
    const needle = squash(line);
    const at = hay.indexOf(needle, cursor);
    if (at >= 0) {
      inOrder++;
      cursor = at + needle.length;
    } else {
      outOfOrder.push(line);
    }
  }
  const pairs = Math.max(found.length, 1);

  const headingTitles = layout.body
    .flatMap((b) => (b.type === 'group' ? b.blocks : [b]))
    .filter((b) => b.type === 'heading' && b.level === 2)
    .map((b) => (b.type === 'heading' ? b.runs.map((r) => r.text).join('') : ''));
  const sideTitles = (layout.sidebar?.blocks ?? [])
    .flatMap((b) => (b.type === 'group' ? b.blocks : [b]))
    .filter((b) => b.type === 'heading')
    .map((b) => (b.type === 'heading' ? b.runs.map((r) => r.text).join('') : ''));
  const titles = [...headingTitles, ...sideTitles].filter((t) => t.trim() !== '');
  const headingsMissing = titles.filter((t) => !hay.includes(squash(t)));

  const email = doc.basics.email;
  const phone = doc.basics.phone;
  const contactMissing: string[] = [];
  if (email && !hay.includes(squash(email))) contactMissing.push('email address');
  if (phone && !hay.includes(squash(phone))) contactMissing.push('phone number');
  const looksLikeContact = EMAIL.test(extractedText) || PHONE.test(extractedText);

  const share = expected.length === 0 ? 1 : found.length / expected.length;
  const orderShare = inOrder / pairs;

  return {
    expectedLines: expected.length,
    measures: [
      {
        id: 'text-recovered',
        status: share === 1 ? 'good' : share >= 0.95 ? 'check' : 'problem',
        title: 'Text recovered from the PDF',
        detail: `${found.length} of ${expected.length} lines`,
        explanation:
          share === 1
            ? 'Every line of your resume can be read from the PDF as text.'
            : 'Some lines could not be read back as text. A parser would miss them.',
        examples: missing.slice(0, 10),
      },
      {
        id: 'reading-order',
        status: outOfOrder.length === 0 ? 'good' : orderShare >= 0.95 ? 'check' : 'problem',
        title: 'Reading order',
        detail: outOfOrder.length === 0 ? 'Same order as your resume' : `${outOfOrder.length} line(s) out of order`,
        explanation:
          outOfOrder.length === 0
            ? 'The text comes out of the PDF in the order you wrote it.'
            : 'Parts of the text come out of the PDF in a different order than you wrote them, which can mix up sections. This usually happens with multi-column layouts.',
        examples: outOfOrder.slice(0, 10),
      },
      {
        id: 'headings-found',
        status: headingsMissing.length === 0 ? 'good' : 'problem',
        title: 'Section headings readable',
        detail:
          titles.length === 0
            ? 'No sections with content yet'
            : `${titles.length - headingsMissing.length} of ${titles.length} headings`,
        explanation:
          headingsMissing.length === 0
            ? 'Every section heading can be read as text, so a parser can find where sections start.'
            : 'Some section headings could not be read as text.',
        examples: headingsMissing,
      },
      {
        id: 'contact-found',
        status:
          contactMissing.length === 0 && (email || phone) ? 'good' : contactMissing.length > 0 ? 'problem' : 'check',
        title: 'Contact details readable',
        detail:
          contactMissing.length > 0
            ? `Not found: ${contactMissing.join(', ')}`
            : email || phone
              ? 'Email and phone found as written'
              : looksLikeContact
                ? 'Contact details found'
                : 'No email or phone on the resume',
        explanation:
          contactMissing.length > 0
            ? 'Your contact details could not be read back exactly as you wrote them.'
            : email || phone
              ? 'Your email and phone number can be read exactly as you wrote them.'
              : 'Add an email address or phone number so systems and recruiters can contact you.',
        examples: [],
      },
    ],
  };
}
