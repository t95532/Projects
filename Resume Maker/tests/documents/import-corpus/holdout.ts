/**
 * The FIRST held-out test set (Phase 9 milestone 2, round 1): different people in layouts the importer was not tuned
 * on. Written in full before its first run; that first run is on record (jobs recognised in 7 of 16 cases, text kept
 * 105 of 114). It was then used to improve the importer, so it now counts as TUNING data; the honest estimate comes
 * from the second held-out set (holdout2.ts).
 */
import { date, docx, p, para, pdf, range, run, schoolLine, TAB, table, type CorpusCase, type Item } from './layouts.ts';
import type { Person } from './people.ts';

const P = {
  priya: {
    name: 'Priya Raman',
    email: 'priya.raman@example.com',
    phone: '+61 2 5550 3344',
    city: 'Sydney',
    country: 'Australia',
    jobs: [
      {
        role: 'Clinical Pharmacist',
        org: 'Harbourside Health',
        start: { year: 2019 },
        end: 'present',
        bullets: ['Review medication charts for 60 inpatients a day.', 'Lead the antimicrobial stewardship rounds.'],
      },
      {
        role: 'Community Pharmacist',
        org: 'Greenway Pharmacy',
        start: { year: 2015 },
        end: { year: 2019 },
        bullets: ['Dispensed and counselled patients in a busy suburban pharmacy.'],
      },
    ],
    education: [
      { qualification: 'Bachelor of Pharmacy', institution: 'University of New South Wales', end: { year: 2014 } },
    ],
    skills: ['Medication Review', 'Clinical Governance', 'Patient Counselling', 'Antimicrobial Stewardship'],
  },
  tomas: {
    name: 'Tomás Herrera',
    email: 'tomas.herrera@example.com',
    phone: '+34 91 555 2840',
    city: 'Madrid',
    country: 'Spain',
    jobs: [
      {
        role: 'Project Engineer',
        org: 'Iberia Infraestructuras',
        start: { year: 2019, month: 6 },
        end: 'present',
        bullets: [
          'Supervise the construction of two motorway bridges worth €40M.',
          'Coordinate twelve subcontractors on site.',
        ],
      },
      {
        role: 'Site Engineer',
        org: 'Construcciones Sierra',
        start: { year: 2016, month: 3 },
        end: { year: 2019, month: 5 },
        bullets: ['Checked reinforcement and concrete pours against drawings.'],
      },
    ],
    education: [
      {
        qualification: 'Master',
        field: 'Civil Engineering',
        institution: 'Polytechnic University of Madrid',
        end: { year: 2016 },
      },
    ],
    skills: ['AutoCAD', 'Civil 3D', 'Project Planning', 'Site Supervision'],
    certifications: ['PMP'],
  },
  hannah: {
    name: 'Hannah Clarke',
    email: 'hannah.clarke@example.com',
    phone: '07700 900123',
    city: 'Bristol',
    country: 'UK',
    jobs: [
      {
        role: 'HR Manager',
        org: 'Avon Valley Foods',
        start: { year: 2018, month: 1 },
        end: 'present',
        bullets: ['Run recruitment for 300 staff across three sites.', 'Introduced a new appraisal process.'],
      },
      {
        role: 'HR Advisor',
        org: 'Severn Housing Trust',
        start: { year: 2014, month: 9 },
        end: { year: 2017, month: 12 },
        bullets: ['Advised managers on absence and disciplinary cases.'],
      },
    ],
    education: [{ qualification: 'BA', field: 'Psychology', institution: 'University of Exeter', end: { year: 2014 } }],
    skills: ['Employee Relations', 'Recruitment', 'Employment Law', 'Workday'],
  },
  marco: {
    name: 'Marco Bianchi',
    email: 'marco.bianchi@example.com',
    phone: '+1 312 555 0176',
    city: 'Chicago',
    country: 'IL',
    jobs: [
      {
        role: 'Head Chef',
        org: 'Lakeshore Trattoria',
        start: { year: 2019, month: 6 },
        end: 'present',
        bullets: [
          'Lead a kitchen team of nine serving 200 covers a night.',
          'Cut food waste by 18% with new ordering.',
        ],
      },
      {
        role: 'Sous Chef',
        org: 'The Copper Pot',
        start: { year: 2015, month: 4 },
        end: { year: 2019, month: 5 },
        bullets: ['Ran the pass on busy weekend services.'],
      },
    ],
    education: [
      {
        qualification: 'Diploma',
        field: 'Culinary Arts',
        institution: 'Midwest Culinary Institute',
        end: { year: 2014 },
      },
    ],
    skills: ['Menu Development', 'Food Safety', 'Cost Control', 'Team Leadership'],
  },
  ama: {
    name: 'Ama Owusu',
    email: 'ama.owusu@example.com',
    phone: '+1 647 555 0112',
    city: 'Toronto',
    country: 'ON',
    jobs: [
      {
        role: 'Project Manager',
        org: 'Maple Systems Inc.',
        start: { year: 2020, month: 1 },
        end: 'present',
        bullets: ['Deliver ERP rollouts for clients with up to 2,000 users.', 'Keep projects within 5% of budget.'],
      },
      {
        role: 'Business Analyst',
        org: 'Lakeview Bank',
        start: { year: 2016, month: 8 },
        end: { year: 2019, month: 12 },
        bullets: ['Wrote requirements for the mobile banking app.', 'Ran user acceptance testing.'],
      },
      {
        role: 'Analyst Intern',
        org: 'Ontario Transit Authority',
        start: { year: 2016, month: 1 },
        end: { year: 2016, month: 6 },
        bullets: ['Built ridership reports in Excel.'],
      },
    ],
    education: [{ qualification: 'MBA', institution: 'Ryerson Business School', end: { year: 2019 } }],
    skills: ['Agile', 'Jira', 'Stakeholder Management', 'Risk Management', 'SQL'],
  },
  ravi: {
    name: 'Ravi Kumar',
    email: 'ravi.kumar@example.com',
    phone: '+91 98450 12345',
    city: 'Bengaluru',
    country: 'India',
    jobs: [
      {
        role: 'Software Engineer',
        org: 'Infotrek Solutions Pvt Ltd',
        start: { year: 2019, month: 6 },
        end: 'present',
        bullets: ['Developed REST APIs in Java and Spring Boot.', 'Reduced page load time by 35%.'],
      },
    ],
    education: [
      {
        qualification: 'B.Tech',
        field: 'Computer Science',
        institution: 'Vellore Institute of Technology',
        end: { year: 2019 },
      },
    ],
    skills: ['Java', 'Spring Boot', 'MySQL', 'Git'],
  },
  chloe: {
    name: 'Chloe Martin',
    email: 'chloe.martin@example.com',
    phone: '+33 1 55 50 12 34',
    city: 'Lyon',
    country: 'France',
    jobs: [
      {
        role: 'Customer Support Lead',
        org: 'Rhône Telecom',
        start: { year: 2018 },
        end: 'present',
        bullets: [
          'Lead a team of eight agents handling 1,500 tickets a week.',
          'Raised customer satisfaction from 78% to 91%.',
        ],
      },
      {
        role: 'Support Agent',
        org: 'Lumière Online',
        start: { year: 2015 },
        end: { year: 2018 },
        bullets: ['Answered customer calls and chats in French and English.'],
      },
    ],
    education: [
      { qualification: 'Licence', field: 'Languages', institution: 'University of Lyon', end: { year: 2015 } },
    ],
    skills: ['Zendesk', 'Coaching', 'Escalation Handling', 'Quality Assurance'],
    languages: ['French', 'English'],
  },
  jonas: {
    name: 'Jonas Berg',
    email: 'jonas.berg@example.com',
    phone: '+46 8 555 019 22',
    city: 'Stockholm',
    country: 'Sweden',
    jobs: [
      {
        role: 'Paralegal',
        org: 'Nordström & Lind Advokatbyrå',
        start: { year: 2020, month: 2 },
        end: 'present',
        bullets: ['Draft contracts and court submissions for four partners.', 'Manage the firm’s case database.'],
      },
      {
        role: 'Legal Assistant',
        org: 'Stockholm City Council',
        start: { year: 2017, month: 8 },
        end: { year: 2020, month: 1 },
        bullets: ['Prepared case files for the planning department.'],
      },
    ],
    education: [{ qualification: 'Bachelor of Laws', institution: 'Stockholm University', end: { year: 2017 } }],
    skills: ['Legal Research', 'Contract Drafting', 'Case Management', 'GDPR'],
    languages: ['Swedish', 'English', 'German'],
  },
} satisfies Record<string, Person>;

// ── Word ──────────────────────────────────────────────────────────────

/** A two-column table: a narrow sidebar cell (contact, skills) and a wide main cell. "Role at Company", years only. */
function wordTableSidebar(x: Person): Uint8Array {
  const side = [
    p('Contact', { bold: true }),
    p(x.phone),
    p(x.email),
    p(`${x.city}, ${x.country}`),
    p('Skills', { bold: true }),
    p(x.skills.join(', ')),
  ].join('');
  const main = [
    p(x.name, { bold: true, size: 24 }),
    p('Work History', { bold: true, size: 14 }),
    ...x.jobs.flatMap((j) => [
      p(`${j.role} at ${j.org}`, { bold: true }),
      p(range(j, 'short', ' - ')),
      ...j.bullets.map((b) => p(b, { list: true })),
    ]),
    p('Education', { bold: true, size: 14 }),
    ...x.education.map((s) => p(`${schoolLine(s, ' of ')}, ${s.institution}, ${s.end.year}`)),
  ].join('');
  return docx(table([[side, main]]));
}

/** The employer on its own line, then "Role, March 2016 to May 2019"; "Core Competencies"; certificates with years. */
function wordCompanyFirst(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { style: 'Title' }),
      p(`${x.email} | ${x.phone} | ${x.city}, ${x.country}`),
      p('Employment', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        p(j.org, { bold: true }),
        p(`${j.role}, ${range(j, 'long', ' to ')}`, { italic: true }),
        ...j.bullets.map((b) => p(b, { style: 'ListParagraph', list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) => p(`${schoolLine(s, ' in ')} – ${s.institution} (${s.end.year})`)),
      p('Core Competencies', { style: 'Heading1' }),
      p(x.skills.join(' • ')),
      ...(x.certifications
        ? [p('Certifications', { style: 'Heading1' }), ...x.certifications.map((c) => p(`${c} (2021)`))]
        : []),
    ].join(''),
  );
}

/** Name in the page header, contact details in the footer; "Company | City" then "Role | dates". */
function wordHeaderFooter(x: Person): Uint8Array {
  return docx(
    [
      p('Professional Summary', { style: 'Heading1' }),
      p('People-focused HR professional with ten years in the private and public sectors.'),
      p('Career History', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        para(run(j.org, { bold: true }) + run(' | ') + run(x.city)),
        para(run(j.role, { italic: true }) + TAB + run(range(j, 'short'))),
        ...j.bullets.map((b) => p(b, { style: 'ListBullet', list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) => para(run(`${schoolLine(s, ' ')}, ${s.institution}`) + TAB + run(String(s.end.year)))),
      p('Skills', { style: 'Heading1' }),
      p(x.skills.join(', ')),
    ].join(''),
    p(x.name, { bold: true, size: 22 }),
    p(`${x.phone} · ${x.email} · ${x.city}`),
  );
}

/** Google Docs template style: Title, sub-headings "Company, City — Role", dates in capitals. */
function googleTemplate(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { style: 'Title' }),
      p(`${x.city}, ${x.country}`),
      p(x.phone),
      p(x.email),
      p('EXPERIENCE', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        p(`${j.org}, ${x.city} — ${j.role}`, { style: 'Heading2' }),
        p(range(j, 'long').toUpperCase()),
        ...j.bullets.map((b) => p(b)),
      ]),
      p('EDUCATION', { style: 'Heading1' }),
      ...x.education.flatMap((s) => [
        p(`${s.institution}, ${x.city} — ${schoolLine(s, ' in ')}`, { style: 'Heading2' }),
        p(String(s.end.year)),
      ]),
      p('SKILLS', { style: 'Heading1' }),
      ...x.skills.map((k) => p(k, { list: true })),
    ].join(''),
  );
}

// ── PDF ───────────────────────────────────────────────────────────────

/** Two columns with the sidebar on the RIGHT, written row by row across both. */
function pdfRightSidebar(x: Person): Promise<Uint8Array> {
  const main: Item[] = [];
  const side: Item[] = [];
  let ym = 50;
  const m = (text: string, o: Partial<Item> = {}) => {
    main.push({ text, x: 40, y: ym, ...o });
    ym += 14;
  };
  m(x.name, { size: 22, bold: true });
  ym += 14;
  m('EXPERIENCE', { bold: true, size: 12 });
  for (const j of x.jobs) {
    m(`${j.role}, ${j.org}`, { bold: true });
    m(range(j, 'short'), { italics: true });
    j.bullets.forEach((b) => m(`• ${b}`));
    ym += 10;
  }
  m('EDUCATION', { bold: true, size: 12 });
  for (const s of x.education) {
    m(`${schoolLine(s, ' in ')}, ${s.institution}`);
    m(String(s.end.year));
  }
  let ys = 50;
  const s = (text: string, bold = false) => {
    side.push({ text, x: 420, y: ys, bold, size: bold ? 11 : 9.5 });
    ys += 14;
  };
  s('CONTACT', true);
  s(x.email);
  s(x.phone);
  s(`${x.city}, ${x.country}`);
  ys += 14;
  s('SKILLS', true);
  x.skills.forEach((k) => s(k));
  return pdf([...main, ...side].toSorted((a, b) => a.y - b.y || a.x - b.x));
}

/** Two pages: the work history continues on page 2 (each page drawn at the same positions). */
async function pdfTwoPages(x: Person): Promise<Uint8Array> {
  const out: (Item & { page: number })[] = [];
  let y = 50;
  let page = 1;
  const line = (text: string, o: Partial<Item> = {}, gap = 15) => {
    if (y > 780) {
      page += 1;
      y = 50;
    }
    out.push({ text, x: 50, y, page, ...o });
    y += gap;
  };
  line(x.name, { size: 20, bold: true }, 26);
  line(`${x.email} | ${x.phone} | ${x.city}, ${x.country}`, {}, 24);
  line('PROFESSIONAL EXPERIENCE', { size: 12, bold: true }, 20);
  for (const [i, j] of x.jobs.entries()) {
    if (i === 1) y = 790; // the next job starts on page 2
    line(`${j.role} – ${j.org}`, { bold: true });
    line(range(j, 'short'), { italics: true });
    j.bullets.forEach((b) => line(`• ${b}`, { x: 60 }));
    y += 8;
  }
  line('EDUCATION', { size: 12, bold: true }, 20);
  x.education.forEach((s) => line(`${s.qualification}, ${s.institution}, ${s.end.year}`));
  line('SKILLS', { size: 12, bold: true }, 20);
  line(x.skills.join(', '));
  const def = {
    pageSize: 'A4',
    pageMargins: [0, 0, 0, 0],
    defaultStyle: { font: 'Carlito', fontSize: 10 },
    content: out.map((i, n) => ({
      text: i.text,
      absolutePosition: { x: i.x, y: i.y },
      fontSize: i.size ?? 10,
      bold: i.bold ?? false,
      italics: i.italics ?? false,
      ...(n > 0 && (out[n - 1]?.page ?? 1) < i.page ? { pageBreak: 'before' } : {}),
    })),
  };
  const { createNodePdfEngine } = await import('@applymate/render-pdf/node');
  const buffer = await createNodePdfEngine().createPdf(def).getBuffer();
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

/** A form-like layout common in India: labelled fields and a qualifications table with CGPA. */
function pdfLabelled(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  const line = (text: string, o: Partial<Item> = {}, gap = 15) => {
    out.push({ text, x: 50, y, ...o });
    y += gap;
  };
  line(x.name.toUpperCase(), { size: 18, bold: true }, 24);
  line(`Mobile: ${x.phone}`);
  line(`Email: ${x.email}`);
  line(`Address: ${x.city}, ${x.country}`, {}, 24);
  line('CAREER OBJECTIVE', { bold: true, size: 12 }, 18);
  line('To build reliable software as part of a strong engineering team.', {}, 24);
  line('ACADEMIC QUALIFICATIONS', { bold: true, size: 12 }, 18);
  for (const s of x.education) {
    out.push(
      { text: `${s.qualification} (${s.field ?? ''})`, x: 50, y },
      { text: s.institution, x: 180, y },
      { text: String(s.end.year), x: 400, y },
      { text: '8.4 CGPA', x: 460, y },
    );
    y += 24;
  }
  line('PROFESSIONAL EXPERIENCE', { bold: true, size: 12 }, 18);
  for (const j of x.jobs) {
    line(`Company: ${j.org}`, { bold: true });
    line(`Designation: ${j.role}`);
    line(`Duration: ${range(j, 'long')}`);
    j.bullets.forEach((b) => line(`• ${b}`, { x: 60 }));
    y += 8;
  }
  line('TECHNICAL SKILLS', { bold: true, size: 12 }, 18);
  line(x.skills.join(', '));
  return pdf(out);
}

/** Dates in a left margin column, "Role — Employer" on the right; skills two to a line. */
function pdfMarginDates(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  out.push({ text: x.name, x: 130, y, size: 20, bold: true });
  y += 26;
  out.push({ text: `${x.city}, ${x.country} · ${x.email} · ${x.phone}`, x: 130, y });
  y += 26;
  out.push({ text: 'Experience', x: 130, y, size: 13, bold: true });
  y += 18;
  for (const j of x.jobs) {
    out.push({
      text: `${date(j.start, 'short')} – ${j.end === 'present' ? 'today' : date(j.end, 'short')}`,
      x: 40,
      y,
      size: 9,
    });
    out.push({ text: `${j.role} — ${j.org}`, x: 130, y, bold: true });
    y += 14;
    for (const b of j.bullets) {
      out.push({ text: b, x: 130, y });
      y += 13;
    }
    y += 8;
  }
  out.push({ text: 'Education', x: 130, y, size: 13, bold: true });
  y += 18;
  for (const s of x.education) {
    out.push(
      { text: String(s.end.year), x: 40, y, size: 9 },
      { text: `${schoolLine(s, ', ')} — ${s.institution}`, x: 130, y },
    );
    y += 16;
  }
  out.push({ text: 'Skills', x: 130, y, size: 13, bold: true });
  y += 18;
  for (let i = 0; i < x.skills.length; i += 2) {
    out.push({ text: x.skills[i] ?? '', x: 130, y });
    if (x.skills[i + 1]) out.push({ text: x.skills[i + 1] ?? '', x: 330, y });
    y += 14;
  }
  if (x.languages) {
    y += 6;
    out.push({ text: 'Languages', x: 130, y, size: 13, bold: true });
    y += 18;
    out.push({ text: x.languages.map((l, i) => (i === 0 ? `${l} (native)` : `${l} (fluent)`)).join(', '), x: 130, y });
  }
  return pdf(out);
}

const wrap = (f: (x: Person) => Uint8Array) => (x: Person) => Promise.resolve(f(x));
const make = (
  id: string,
  imitates: string,
  format: 'docx' | 'pdf',
  person: Person,
  build: (x: Person) => Promise<Uint8Array>,
  omits: readonly string[] = [],
): CorpusCase => ({ id, imitates, format, person, omits, build: () => build(person) });

export const HOLDOUT: CorpusCase[] = [
  make(
    'h-word-table-sidebar',
    'Word, two-column table (sidebar cell), "Role at Company", years only',
    'docx',
    P.priya,
    wrap(wordTableSidebar),
  ),
  make(
    'h-word-company-first',
    'Word, employer line then "Role, March 2016 to May 2019"',
    'docx',
    P.tomas,
    wrap(wordCompanyFirst),
  ),
  make(
    'h-word-header-footer',
    'Word, name in the header, contact details in the footer',
    'docx',
    P.hannah,
    wrap(wordHeaderFooter),
  ),
  make(
    'h-google-template',
    'Google Docs template: "Company, City — Role", dates in capitals',
    'docx',
    P.chloe,
    wrap(googleTemplate),
    ['languages'],
  ),
  make('h-pdf-right-sidebar', 'Two columns, sidebar on the right, written row by row', 'pdf', P.marco, pdfRightSidebar),
  make('h-pdf-two-pages', 'Two pages, work history continues on page 2', 'pdf', P.ama, pdfTwoPages),
  make(
    'h-pdf-labelled',
    'Form-like (India): "Company:", "Designation:", "Duration:", CGPA table',
    'pdf',
    P.ravi,
    pdfLabelled,
  ),
  make(
    'h-pdf-margin-dates',
    'Dates in a left margin column, "Role — Employer", skills two to a line',
    'pdf',
    P.jonas,
    pdfMarginDates,
  ),
];
