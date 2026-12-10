// @vitest-environment node
import type { Section } from '@applymate/resume-schema';
import { describe, expect, it } from 'vitest';
import { importResumeFromLines, REVIEW_SECTION_TITLE } from './importResume.ts';
import {
  ImportFileError,
  inflateRaw,
  linesFromDocumentXml,
  linesFromPdfItems,
  readZipEntry,
  stylesFromXml,
  type ImportLine,
} from './importSources.ts';

const L = (...parts: string[]): ImportLine => ({ parts });
const NOW = new Date('2026-11-26T00:00:00Z');
const run = (lines: ImportLine[]) => importResumeFromLines(lines, { title: 'Imported', now: NOW });

/** A plain resume as many other tools produce it (synthetic person). */
const PLAIN = [
  L('Meera Iyer'),
  L('Data Analyst'),
  L('meera.iyer@example.com | +91 90000 11111 | Chennai, India | linkedin.com/in/meera-example'),
  L('SUMMARY'),
  L('Analyst with three years of experience in retail reporting.'),
  L('EXPERIENCE'),
  L('Data Analyst at Example Retail Pvt Ltd', 'Mar 2023 – Present'),
  L('- Built weekly sales dashboards in Power BI.'),
  L('- Automated stock reports with Python.'),
  L('Junior Analyst | Sample Foods', '06/2021 - 02/2023'),
  L('• Cleaned supplier data in SQL.'),
  L('EDUCATION'),
  L('Anna University', '2017 – 2021'),
  L('Bachelor of Engineering in Computer Science'),
  L('SKILLS'),
  L('SQL, Python, Power BI, Excel'),
  L('LANGUAGES'),
  L('Tamil - Native, English - Fluent'),
  L('HOBBIES'),
  L('Chess and cycling'),
];

describe('resume importer', () => {
  it('reads a plain layout: contact details, sections, entries, dates and bullets', () => {
    const { doc, report } = run(PLAIN);
    expect(doc.basics).toMatchObject({
      fullName: 'Meera Iyer',
      headline: 'Data Analyst',
      email: 'meera.iyer@example.com',
      phone: '+91 90000 11111',
      location: { city: 'Chennai', country: 'India' },
    });
    expect(doc.basics.links).toEqual([
      expect.objectContaining({ label: 'LinkedIn', url: 'https://linkedin.com/in/meera-example' }),
    ]);
    expect(report.found).toEqual({ name: true, email: true, phone: true });

    const exp = doc.sections.find((s) => s.kind === 'experience');
    if (exp?.kind !== 'experience') throw new Error('no experience');
    expect(exp.items.map((i) => [i.role, i.organization])).toEqual([
      ['Data Analyst', 'Example Retail Pvt Ltd'],
      ['Junior Analyst', 'Sample Foods'],
    ]);
    expect(exp.items[0]?.dates).toEqual({ start: { year: 2023, month: 3 }, end: 'present' });
    expect(exp.items[1]?.dates).toEqual({ start: { year: 2021, month: 6 }, end: { year: 2023, month: 2 } });
    expect(exp.items.map((i) => i.bullets.length)).toEqual([2, 1]);
    expect(exp.items[0]?.bullets[0]).toMatchObject({ origin: 'imported' });

    const edu = doc.sections.find((s) => s.kind === 'education');
    if (edu?.kind !== 'education') throw new Error('no education');
    expect(edu.items[0]).toMatchObject({
      institution: 'Anna University',
      qualification: 'Bachelor of Engineering',
      field: 'Computer Science',
      dates: { start: { year: 2017 }, end: { year: 2021 } },
    });

    const langs = doc.sections.find((s) => s.kind === 'languages');
    if (langs?.kind !== 'languages') throw new Error('no languages');
    expect(langs.items.map((i) => [i.language, i.proficiency])).toEqual([
      ['Tamil', 'native'],
      ['English', 'fluent'],
    ]);
    // The resume's own heading is kept (capitals become title case); a heading equal to the default is not
    // stored; an unknown heading becomes a section of its own.
    expect(doc.sections.find((s) => s.kind === 'summary')?.title).toBe('Summary');
    expect(doc.sections.find((s) => s.kind === 'experience')?.title).toBe('Experience');
    expect(doc.sections.find((s) => s.kind === 'education')?.title).toBeUndefined();
    expect(doc.sections.find((s) => s.kind === 'custom')).toMatchObject({ title: 'Hobbies' });
  });

  it('the report names sections as the user will see them', () => {
    expect(run(PLAIN).report.sections.map((s) => s.title)).toEqual([
      'Summary',
      'Experience',
      'Education',
      'Skills',
      'Languages',
      'Hobbies',
    ]);
    const { report } = run([L('Meera Iyer'), L('Professional Summary'), L('Analyst.')]);
    expect(report.sections).toEqual([{ title: 'Professional Summary', kind: 'summary', entries: 1 }]);
  });

  it('reports what to check, honestly', () => {
    expect(run(PLAIN).report.review).toEqual([
      'Check each job title and employer: resumes order them differently, so they may be swapped.',
      'Bold text, links inside sentences and photos are not imported.',
    ]);
    const bare = run([L('Some words without structure.'), L('More words.')]);
    expect(bare.report.found).toEqual({ name: false, email: false, phone: false });
    expect(bare.report.review).toContain('No name was found. Add it under Personal details.');
    expect(bare.report.review).toContain(
      `Some text could not be placed. It is kept in “${REVIEW_SECTION_TITLE}”: move it or delete it.`,
    );
  });

  it('never drops text it cannot place', () => {
    const { doc } = run([
      L('Meera Iyer'),
      L('Data Analyst'),
      L('A line before any heading'),
      L('EXPERIENCE'),
      L('Analyst', '2020 – 2021'),
    ]);
    const review = doc.sections.find((s) => s.kind === 'custom' && s.title === REVIEW_SECTION_TITLE);
    expect(JSON.stringify(review)).toContain('A line before any heading');
  });

  it('an empty or scanned document gives an empty draft and says so', () => {
    const { doc, report } = run([]);
    expect(doc.sections).toEqual([]);
    expect(report.lineCount).toBe(0);
    expect(report.found.name).toBe(false);
  });

  it('cleans control characters and respects length limits', () => {
    const { doc } = run([L('Meera\u0007 Iyer'), L('SUMMARY'), L('x'.repeat(5000))]);
    expect(doc.basics.fullName).toBe('Meera Iyer');
    const summary = doc.sections.find((s) => s.kind === 'summary');
    expect(summary?.kind === 'summary' && summary.content[0]?.type === 'text' && summary.content[0].text.length).toBe(
      2000,
    );
  });
});

/** The first section of a kind, typed. */
const section = <K extends 'experience' | 'technicalSkills' | 'certifications' | 'languages'>(
  doc: ReturnType<typeof run>['doc'],
  kind: K,
) => {
  const s = doc.sections.find((x): x is Extract<Section, { kind: K }> => x.kind === kind);
  if (!s) throw new Error(`no ${kind} section`);
  return s;
};

describe('other tools’ layouts (Phase 9 M2; measured on real files in tests/documents/import-accuracy.test.ts)', () => {
  it('a line that only partly looks like contact details is kept, never dropped', () => {
    const { doc } = run([
      L('Marco Bianchi'),
      L('marco@example.com | +1 312 555 0176 | Chicago, IL'),
      L('Head Chef, Lakeshore Trattoria', 'Chicago, IL'),
      L('EXPERIENCE', '+1 312 555 0176'),
      L('EXPERIENCE'),
      L('Sous Chef, The Copper Pot', 'Apr 2015 – May 2019'),
    ]);
    const review = doc.sections.find((s) => s.kind === 'custom' && s.title === REVIEW_SECTION_TITLE);
    expect(JSON.stringify(review)).toContain('Head Chef, Lakeshore Trattoria');
    expect(JSON.stringify(review)).toContain('EXPERIENCE');
    expect(doc.basics).toMatchObject({ email: 'marco@example.com', phone: '+1 312 555 0176' });
  });

  it('capitals inside a skills or certificates list are items, not headings', () => {
    const { doc } = run([
      L('Grace Mensah'),
      L('SKILLS'),
      L('IFRS'),
      L('SQL'),
      L('Payroll'),
      L('CERTIFICATIONS'),
      L('ACCA'),
    ]);
    expect(section(doc, 'technicalSkills').groups.flatMap((g) => g.skills)).toEqual(['IFRS', 'SQL', 'Payroll']);
    expect(section(doc, 'certifications').items.map((c) => c.name)).toEqual(['ACCA']);
  });

  it('a certificate list on one line is split; a certificate and its issuer are not', () => {
    const { doc } = run([
      L('Wei Zhang'),
      L('CERTIFICATIONS'),
      L('AWS Certified Developer, Azure Fundamentals, PMP'),
      L('Certified Scrum Master, Scrum Alliance'),
    ]);
    expect(section(doc, 'certifications').items.map((c) => c.name)).toEqual([
      'AWS Certified Developer',
      'Azure Fundamentals',
      'PMP',
      'Certified Scrum Master, Scrum Alliance',
    ]);
  });

  it('the job title and employer are recognised whichever comes first, with the place split off', () => {
    const { doc } = run([
      L('Maria Lopez'),
      L('EXPERIENCE'),
      L('Brightleaf Apps — Product Designer', 'Mar 2021 - Present'),
      L('- Led the redesign of onboarding.'),
      L('Cascade Cloud', 'Seattle, WA'),
      L('Software Engineer', 'July 2021 – Present'),
      L('- Built a TypeScript service.'),
      L('Registered Nurse', 'Jun 2020 – Present'),
      L('Hillcrest Medical Center, Austin, TX'),
      L('- Cared for patients.'),
    ]);
    expect(section(doc, 'experience').items.map((i) => [i.role, i.organization, i.location ?? ''])).toEqual([
      ['Product Designer', 'Brightleaf Apps', ''],
      ['Software Engineer', 'Cascade Cloud', 'Seattle, WA'],
      ['Registered Nurse', 'Hillcrest Medical Center', 'Austin, TX'],
    ]);
  });

  it('labelled fields ("Company:", "Designation:", "Duration:") fill the right fields', () => {
    const { doc } = run([
      L('Ravi Kumar'),
      L('PROFESSIONAL EXPERIENCE'),
      L('Company: Infotrek Solutions Pvt Ltd'),
      L('Designation: Software Engineer'),
      L('Duration: June 2019 – Present'),
      L('• Developed REST APIs.'),
    ]);
    expect(section(doc, 'experience').items[0]).toMatchObject({
      role: 'Software Engineer',
      organization: 'Infotrek Solutions Pvt Ltd',
      dates: { start: { year: 2019, month: 6 }, end: 'present' },
      bullets: [expect.objectContaining({ content: [{ type: 'text', text: 'Developed REST APIs.' }] })],
    });
  });

  it('spoken languages listed under Skills move to Languages; programming languages stay', () => {
    const { doc } = run([
      L('Sofia Romano'),
      L('SKILLS'),
      L('Languages: Italian, English'),
      L('Languages: TypeScript, Go'),
    ]);
    expect(section(doc, 'languages').items.map((l) => l.language)).toEqual(['Italian', 'English']);
    expect(section(doc, 'technicalSkills').groups).toEqual([
      expect.objectContaining({ name: 'Languages', skills: ['TypeScript', 'Go'] }),
    ]);
  });
});

describe('import sources', () => {
  it('PDF items: one line per baseline; far-apart items stay separate parts', () => {
    const lines = linesFromPdfItems([
      [
        { str: 'Analyst', x: 50, y: 700, width: 40, fontSize: 10 },
        { str: '2020 – 2021', x: 450, y: 700, width: 60, fontSize: 10 },
        { str: 'Built ', x: 50, y: 686, width: 25, fontSize: 10 },
        { str: 'dashboards', x: 76, y: 686, width: 50, fontSize: 10 },
      ],
    ]);
    expect(lines.map((l) => l.parts)).toEqual([['Analyst', '2020 – 2021'], ['Built dashboards']]);
  });

  it('DOCX XML: paragraphs, tabs as parts, list items as bullets, styles resolved to sizes and headings', () => {
    const styles = stylesFromXml(
      '<w:styles><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:sz w:val="48"/></w:rPr></w:style>' +
        '<w:style w:type="paragraph" w:styleId="H1"><w:name w:val="heading 1"/><w:rPr><w:sz w:val="28"/></w:rPr></w:style></w:styles>',
    );
    const lines = linesFromDocumentXml(
      '<w:document><w:body>' +
        '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Meera Iyer</w:t></w:r></w:p>' +
        '<w:p><w:pPr><w:pStyle w:val="H1"/></w:pPr><w:r><w:t>Work &amp; Projects</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>Analyst</w:t></w:r><w:r><w:tab/><w:t>2020</w:t></w:r></w:p>' +
        '<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t xml:space="preserve">Built dashboards</w:t></w:r></w:p>' +
        '</w:body></w:document>',
      styles,
    );
    expect(lines).toEqual([
      { parts: ['Meera Iyer'], size: 24, title: true },
      { parts: ['Work & Projects'], size: 14, heading: true },
      { parts: ['Analyst', '2020'] },
      { parts: ['Built dashboards'], bullet: true },
    ]);
  });

  it('stops decompressing as soon as the size limit is passed, whatever size the file declares (zip bomb)', async () => {
    // 5 MB of zeros compresses to a few KB; it declares a tiny size, as a zip bomb would.
    const zeros = new Uint8Array(5 * 1024 * 1024);
    const compressed = new Uint8Array(
      await new Response(new Blob([zeros]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(),
    );
    expect(compressed.byteLength).toBeLessThan(50_000);
    await expect(inflateRaw(compressed, 100, 1024 * 1024)).rejects.toMatchObject({ code: 'too-large' });
    await expect(inflateRaw(compressed, 100, 6 * 1024 * 1024)).resolves.toHaveLength(zeros.length);
    await expect(inflateRaw(new Uint8Array([1, 2, 3, 4]), 4)).rejects.toMatchObject({ code: 'damaged' });
  });

  it('refuses files that are not Word documents', async () => {
    await expect(
      readZipEntry(new TextEncoder().encode('%PDF-1.7 not a zip at all, honestly'), 'word/document.xml'),
    ).rejects.toBeInstanceOf(ImportFileError);
  });
});
