/**
 * Test resumes in the layouts other tools typically produce (Phase 9 milestone 2). They are built here, not exported
 * from those tools: Word files are written as Word's own XML (styles, a page header, tables, a text box stored twice
 * as Word does), PDFs are drawn with pdfmake at fixed positions so the order of the text inside the file can match
 * what those tools write (row by row across two columns, column by column, dates in a left column). The importer
 * reads them through the same path as real uploads. Real files from the tools themselves are still the better test;
 * this set is reproducible and contains no personal data.
 */
import { zipSync, strToU8 } from 'fflate';
import { createNodePdfEngine } from '@applymate/render-pdf/node';
import { PEOPLE, type Job, type Person, type YearMonth } from './people.ts';

// ── Dates as people write them ────────────────────────────────────────

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export type DateStyle = 'short' | 'long' | 'numeric' | 'dotted';

export function date(d: YearMonth, style: DateStyle): string {
  const m = (d.month ?? 1) - 1;
  if (d.month === undefined) return String(d.year);
  if (style === 'long') return `${LONG[m]} ${d.year}`;
  if (style === 'numeric') return `${String(d.month).padStart(2, '0')}/${d.year}`;
  if (style === 'dotted') return `${(LONG[m] ?? '').length <= 4 ? LONG[m] : `${SHORT[m]}.`} ${d.year}`;
  return `${SHORT[m]} ${d.year}`;
}
export const range = (job: Job, style: DateStyle, sep = ' – ', present = 'Present') =>
  `${date(job.start, style)}${sep}${job.end === 'present' ? present : date(job.end, style)}`;

// ── Word (.docx), written as Word's XML ───────────────────────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export type RunOpts = { bold?: boolean; italic?: boolean; size?: number };
export const run = (text: string, o: RunOpts = {}) =>
  `<w:r><w:rPr>${o.bold ? '<w:b/>' : ''}${o.italic ? '<w:i/>' : ''}${o.size ? `<w:sz w:val="${o.size * 2}"/>` : ''}</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
export const TAB = '<w:r><w:tab/></w:r>';
export const BR = '<w:r><w:br/></w:r>';
export const para = (runs: string, o: { style?: string; list?: boolean } = {}) =>
  `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.list ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}</w:pPr>${runs}</w:p>`;
export const p = (text: string, o: RunOpts & { style?: string; list?: boolean } = {}) => para(run(text, o), o);
export const table = (rows: string[][]) =>
  `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/></w:tblPr>${rows
    .map(
      (r) =>
        `<w:tr>${r.map((c) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>${c}</w:tc>`).join('')}</w:tr>`,
    )
    .join('')}</w:tbl>`;
/** A floating text box as Word saves it: the DrawingML version and the older VML fallback, both holding the text. */
const textBox = (paragraphs: string) =>
  `<w:p><w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:extent cx="2000000" cy="9000000"/><wp:docPr id="1" name="Sidebar"/><a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:txbx><w:txbxContent>${paragraphs}</w:txbxContent></wps:txbx><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice><mc:Fallback><w:pict><v:shape style="width:157pt;height:708pt"><v:textbox><w:txbxContent>${paragraphs}</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>`;

const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:v="urn:schemas-microsoft-com:vml" mc:Ignorable="wps"';

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListBullet"><w:name w:val="List Bullet"/><w:basedOn w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/></w:style>
</w:styles>`;

export function docx(body: string, header?: string, footer?: string): Uint8Array {
  const ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${ct}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}.styles+xml"/>${header ? `<Override PartName="/word/header1.xml" ContentType="${ct}.header+xml"/>` : ''}${footer ? `<Override PartName="/word/footer1.xml" ContentType="${ct}.footer+xml"/>` : ''}</Types>`,
    ),
    '_rels/.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`,
    ),
    'word/_rels/document.xml.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/>${header ? `<Relationship Id="rId2" Type="${rel}/header" Target="header1.xml"/>` : ''}${footer ? `<Relationship Id="rId3" Type="${rel}/footer" Target="footer1.xml"/>` : ''}</Relationships>`,
    ),
    'word/styles.xml': strToU8(STYLES),
    'word/document.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr>${header ? '<w:headerReference w:type="default" r:id="rId2"/>' : ''}${footer ? '<w:footerReference w:type="default" r:id="rId3"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`,
    ),
  };
  if (header)
    files['word/header1.xml'] = strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${header}</w:hdr>`,
    );
  if (footer)
    files['word/footer1.xml'] = strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${footer}</w:ftr>`,
    );
  return zipSync(files);
}

export const schoolLine = (s: Person['education'][number], sep: string) =>
  `${s.qualification}${s.field ? `${sep}${s.field}` : ''}`;

/** Word's built-in styles: Title, Heading 1, List Bullet; dates after a tab. */
function wordStyles(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { style: 'Title' }),
      p(`${x.city}, ${x.country} | ${x.phone} | ${x.email}`),
      ...(x.summary ? [p('Summary', { style: 'Heading1' }), p(x.summary)] : []),
      p('Experience', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        para(run(`${j.role}, ${j.org}`, { bold: true }) + TAB + run(range(j, 'short'))),
        ...j.bullets.map((b) => p(b, { style: 'ListBullet', list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) => para(run(`${schoolLine(s, ' ')}, ${s.institution}`) + TAB + run(String(s.end.year)))),
      p('Skills', { style: 'Heading1' }),
      p(x.skills.join(', ')),
    ].join(''),
  );
}

/** A common Word template: name and contact details in the page header; dates in the left cell of a table. */
function wordHeaderTable(x: Person): Uint8Array {
  const header = [p(x.name, { bold: true, size: 20 }), p(`${x.phone} • ${x.email} • ${x.city}, ${x.country}`)].join('');
  return docx(
    [
      p('PROFESSIONAL EXPERIENCE', { bold: true }),
      table(
        x.jobs.map((j) => [
          p(range(j, 'short')),
          [
            p(j.role, { bold: true }),
            p(`${j.org}${j.location ? `, ${j.location}` : ''}`),
            ...j.bullets.map((b) => p(`• ${b}`)),
          ].join(''),
        ]),
      ),
      p('EDUCATION', { bold: true }),
      table(
        x.education.map((s) => [p(String(s.end.year)), p(schoolLine(s, ' in '), { bold: true }) + p(s.institution)]),
      ),
      p('SKILLS', { bold: true }),
      p(x.skills.join(' • ')),
      ...(x.certifications
        ? [p('LICENSES & CERTIFICATIONS', { bold: true }), ...x.certifications.map((c) => p(c, { list: true }))]
        : []),
    ].join(''),
    header,
  );
}

/** A designed template: contact details, skills and languages in a floating text box beside the main text. */
function wordTextBox(x: Person): Uint8Array {
  const sidebar = [
    p('CONTACT', { bold: true }),
    p(x.email),
    p(x.phone),
    p(`${x.city}, ${x.country}`),
    p('SKILLS', { bold: true }),
    ...x.skills.map((s) => p(s)),
    ...(x.languages ? [p('LANGUAGES', { bold: true }), ...x.languages.map((l) => p(l))] : []),
  ].join('');
  return docx(
    [
      textBox(sidebar),
      p(x.name, { bold: true, size: 26 }),
      ...(x.headline ? [p(x.headline)] : []),
      p('Experience', { style: 'Heading2' }),
      ...x.jobs.flatMap((j) => [
        p(`${j.org} — ${j.role}`, { bold: true }),
        p(range(j, 'short', ' - ')),
        ...j.bullets.map((b) => p(b, { style: 'ListParagraph', list: true })),
      ]),
      p('Education', { style: 'Heading2' }),
      ...x.education.flatMap((s) => [p(schoolLine(s, ' in ')), p(`${s.institution}, ${s.end.year}`)]),
    ].join(''),
  );
}

/** A Google Docs export: a big name without the Title style, "Role | Company" headings, dot-separated skills. */
function googleDocs(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { size: 26 }),
      p(`${x.city}, ${x.country} · ${x.phone} · ${x.email}`),
      p('Experience', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        p(`${j.role} | ${j.org}`, { style: 'Heading2' }),
        p(range(j, 'long')),
        ...j.bullets.map((b) => p(b, { list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.flatMap((s) => [
        p(s.institution, { style: 'Heading2' }),
        p(`${schoolLine(s, ', ')} · ${s.end.year}`),
      ]),
      p('Skills', { style: 'Heading1' }),
      p(x.skills.join(' · ')),
    ].join(''),
  );
}

/** Plain bold capitals for headings, dates in brackets, line breaks inside paragraphs, skills in a table. */
function wordBoldCaps(x: Person): Uint8Array {
  const half = Math.ceil(x.skills.length / 2);
  return docx(
    [
      p(x.name, { bold: true, size: 18 }),
      p(x.email),
      p(x.phone),
      p(`${x.city}, ${x.country}`),
      p('WORK EXPERIENCE', { bold: true }),
      ...x.jobs.flatMap((j) => [
        p(`${j.role} (${range(j, 'short', ' – ', 'Current')})`, { bold: true }),
        para(run(j.org) + BR + run(j.location ?? '')),
        ...j.bullets.map((b) => p(`- ${b}`)),
      ]),
      p('EDUCATION', { bold: true }),
      ...x.education.map((s) =>
        para(run(`${s.qualification}${s.field ? ` (${s.field})` : ''}`) + BR + run(`${s.institution}, ${s.end.year}`)),
      ),
      p('SKILLS', { bold: true }),
      table([x.skills.slice(0, half).map((s) => p(s)), x.skills.slice(half).map((s) => p(s))]),
      ...(x.certifications ? [p('CERTIFICATIONS', { bold: true }), ...x.certifications.map((c) => p(c))] : []),
    ].join(''),
  );
}

// ── PDF, drawn at fixed positions ─────────────────────────────────────

export type Item = { text: string; x: number; y: number; size?: number; bold?: boolean; italics?: boolean };

export async function pdf(items: Item[]): Promise<Uint8Array> {
  const def = {
    pageSize: 'A4',
    pageMargins: [0, 0, 0, 0],
    defaultStyle: { font: 'Carlito', fontSize: 10 },
    content: items.map((i) => ({
      text: i.text,
      absolutePosition: { x: i.x, y: i.y },
      fontSize: i.size ?? 10,
      bold: i.bold ?? false,
      italics: i.italics ?? false,
    })),
  };
  const buffer = await createNodePdfEngine().createPdf(def).getBuffer();
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

/** Word "Save as PDF", one column: the role on the left and the dates on the right of the same line. */
function pdfSingleColumn(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  const line = (text: string, o: Partial<Item> = {}, gap = 14) => {
    out.push({ text, x: 50, y, ...o });
    y += gap;
  };
  line(x.name, { size: 20, bold: true }, 28);
  line(`${x.city}, ${x.country} | ${x.phone} | ${x.email}`, {}, 24);
  if (x.summary) {
    line('PROFILE', { size: 12, bold: true }, 18);
    line(x.summary, {}, 22);
  }
  line('EXPERIENCE', { size: 12, bold: true }, 18);
  for (const j of x.jobs) {
    out.push({ text: j.role, x: 50, y, bold: true }, { text: range(j, 'short'), x: 440, y });
    y += 14;
    line(j.org, { italics: true });
    for (const b of j.bullets) {
      out.push({ text: '•', x: 58, y });
      line(b, { x: 70 });
    }
    y += 8;
  }
  line('EDUCATION', { size: 12, bold: true }, 18);
  for (const s of x.education) {
    out.push({ text: schoolLine(s, ' in '), x: 50, y, bold: true }, { text: String(s.end.year), x: 500, y });
    y += 14;
    line(s.institution, {}, 20);
  }
  line('SKILLS', { size: 12, bold: true }, 18);
  line(x.skills.join(', '));
  if (x.languages) line(`Languages: ${x.languages.join(', ')}`);
  return pdf(out);
}

/** Two columns on one line grid: a sidebar (contact, skills, languages, education) and the main column. */
function twoColumnItems(x: Person): { side: Item[]; main: Item[] } {
  const side: Item[] = [];
  const main: Item[] = [];
  let ys = 60;
  const s = (text: string, bold = false) => {
    side.push({ text, x: 30, y: ys, bold, size: bold ? 11 : 9.5 });
    ys += 14;
  };
  s('CONTACT', true);
  s(x.phone);
  s(x.email);
  s(`${x.city}, ${x.country}`);
  ys += 14;
  s('SKILLS', true);
  x.skills.forEach((k) => s(k));
  ys += 14;
  if (x.languages) {
    s('LANGUAGES', true);
    x.languages.forEach((l) => s(l));
    ys += 14;
  }
  s('EDUCATION', true);
  for (const e of x.education) {
    s(schoolLine(e, ' in '));
    s(e.institution);
    s(String(e.end.year));
  }
  let ym = 60;
  const m = (text: string, o: Partial<Item> = {}) => {
    main.push({ text, x: 210, y: ym, size: 10, ...o });
    ym += 14;
  };
  m(x.name, { size: 22, bold: true });
  ym += 14;
  if (x.headline) m(x.headline, { size: 12 });
  if (x.summary) {
    m('PROFILE', { bold: true, size: 11 });
    m(x.summary);
  }
  ym += 14;
  m('EXPERIENCE', { bold: true, size: 11 });
  for (const j of x.jobs) {
    m(j.role, { bold: true });
    m(`${j.org} | ${range(j, 'short', ' - ')}`);
    j.bullets.forEach((b) => m(`• ${b}`));
    ym += 14;
  }
  return { side, main };
}

/** Canva-style: the text is written row by row across both columns (sidebar and main text share each line). */
function pdfTwoColumnRows(x: Person): Promise<Uint8Array> {
  const { side, main } = twoColumnItems(x);
  return pdf([...side, ...main].toSorted((a, b) => a.y - b.y || a.x - b.x));
}

/** Browser print of an HTML resume: the sidebar's text first, then the main column's. */
function pdfTwoColumnBlocks(x: Person): Promise<Uint8Array> {
  const { side, main } = twoColumnItems(x);
  return pdf([...side, ...main]);
}

/** LaTeX ("Jake's resume" style): company and place on one line, then the role in italics and the dates. */
function pdfLatex(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 40;
  const pair = (left: string, right: string, o: Partial<Item> = {}) => {
    out.push({ text: left, x: 40, y, ...o }, { text: right, x: 470, y, ...o });
    y += 13;
  };
  out.push({ text: x.name, x: 230, y, size: 22, bold: true });
  y += 28;
  out.push({ text: [x.phone, x.email, x.link].filter(Boolean).join(' | '), x: 150, y });
  y += 22;
  out.push({ text: 'EDUCATION', x: 40, y, size: 12, bold: true });
  y += 17;
  for (const s of x.education) {
    pair(s.institution, s.location ?? '', { bold: true });
    pair(schoolLine(s, ' in '), `Aug. ${s.end.year - 4} – ${date(s.end, 'dotted')}`, { italics: true });
  }
  y += 8;
  out.push({ text: 'EXPERIENCE', x: 40, y, size: 12, bold: true });
  y += 17;
  for (const j of x.jobs) {
    pair(j.org, j.location ?? '', { bold: true });
    pair(j.role, range(j, 'dotted'), { italics: true });
    for (const b of j.bullets) {
      out.push({ text: '•', x: 48, y }, { text: b, x: 58, y });
      y += 13;
    }
    y += 6;
  }
  out.push({ text: 'TECHNICAL SKILLS', x: 40, y, size: 12, bold: true });
  y += 17;
  const half = Math.ceil(x.skills.length / 2);
  out.push({ text: `Languages: ${x.skills.slice(0, half).join(', ')}`, x: 40, y });
  y += 13;
  out.push({ text: `Tools: ${x.skills.slice(half).join(', ')}`, x: 40, y });
  return pdf(out);
}

/** Europass-style: labels and dates in a narrow left column, the details on the right of the same line. */
function pdfEuropass(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  const row = (left: string, right: string, o: Partial<Item> = {}) => {
    if (left) out.push({ text: left, x: 40, y, size: 9 });
    out.push({ text: right, x: 160, y, ...o });
    y += 14;
  };
  out.push({ text: x.name, x: 160, y, size: 18, bold: true });
  y += 28;
  row('Email', x.email);
  row('Phone', x.phone);
  row('Address', `${x.city}, ${x.country}`);
  y += 10;
  out.push({ text: 'WORK EXPERIENCE', x: 40, y, size: 12, bold: true });
  y += 18;
  for (const j of x.jobs) {
    row(range(j, 'numeric'), `${j.role}, ${j.org}`, { bold: true });
    j.bullets.forEach((b) => row('', `• ${b}`));
    y += 6;
  }
  out.push({ text: 'EDUCATION AND TRAINING', x: 40, y, size: 12, bold: true });
  y += 18;
  for (const s of x.education) {
    row(String(s.end.year), schoolLine(s, ' in '), { bold: true });
    row('', s.institution);
  }
  y += 6;
  out.push({ text: 'SKILLS', x: 40, y, size: 12, bold: true });
  y += 18;
  row('', x.skills.join(', '));
  if (x.languages) {
    y += 6;
    out.push({ text: 'LANGUAGE SKILLS', x: 40, y, size: 12, bold: true });
    y += 18;
    row('Mother tongue', x.languages[0] ?? '');
    row('Other languages', x.languages.slice(1).join(', '));
  }
  return pdf(out);
}

export type Format = 'docx' | 'pdf';
/** `omits`: fields the layout itself does not contain (like the real template), so they are not scored. */
export type CorpusCase = {
  id: string;
  imitates: string;
  format: Format;
  person: Person;
  omits: readonly string[];
  build(): Promise<Uint8Array>;
};

const wrap = (f: (x: Person) => Uint8Array) => (x: Person) => Promise.resolve(f(x));
const make = (
  id: string,
  imitates: string,
  format: Format,
  person: Person,
  build: (x: Person) => Promise<Uint8Array>,
  omits: readonly string[] = [],
): CorpusCase => ({ id, imitates, format, person, omits, build: () => build(person) });

export const CORPUS: CorpusCase[] = [
  make(
    'word-styles',
    'Word, built-in styles (Title, Heading 1, List Bullet), dates after a tab',
    'docx',
    PEOPLE.nadia,
    wrap(wordStyles),
  ),
  make(
    'word-header-table',
    'Word template: name and contact in the page header, dates in a table',
    'docx',
    PEOPLE.daniel,
    wrap(wordHeaderTable),
  ),
  make(
    'word-text-box',
    'Word designed template: sidebar in a floating text box',
    'docx',
    PEOPLE.maria,
    wrap(wordTextBox),
  ),
  make(
    'google-docs',
    'Google Docs export: big name without a Title style, "Role | Company"',
    'docx',
    PEOPLE.ethan,
    wrap(googleDocs),
  ),
  make(
    'word-bold-caps',
    'Word, bold capitals for headings, dates in brackets, skills in a table',
    'docx',
    PEOPLE.grace,
    wrap(wordBoldCaps),
  ),
  make('pdf-single-column', 'Word "Save as PDF", one column, dates on the right', 'pdf', PEOPLE.sofia, pdfSingleColumn),
  make(
    'pdf-two-column-rows',
    'Canva-style two columns, text written row by row across both',
    'pdf',
    PEOPLE.aiko,
    pdfTwoColumnRows,
  ),
  make(
    'pdf-two-column-blocks',
    'Two columns written column by column (browser print)',
    'pdf',
    PEOPLE.omar,
    pdfTwoColumnBlocks,
  ),
  make('pdf-latex', 'LaTeX ("Jake\'s resume" style)', 'pdf', PEOPLE.wei, pdfLatex, ['city']),
  make('pdf-europass', 'Europass-style, labels and dates in a left column', 'pdf', PEOPLE.lena, pdfEuropass),
];
