/**
 * Second HELD-OUT test set (Phase 9 milestone 2, round 2). The first held-out set (holdout.ts) was measured once
 * untuned (jobs recognised in 7 of 16 cases), then used to improve the importer, so it now counts as tuning data.
 * This set was written in full before its first run, after those fixes, and its first result is the honest
 * estimate reported in docs/TESTING_STRATEGY.md. Different people, different layouts from both other sets.
 */
import { docx, p, para, pdf, range, run, schoolLine, TAB, table, type CorpusCase, type Item } from './layouts.ts';
import type { Person } from './people.ts';

const P = {
  olivia: {
    name: 'Olivia Grant',
    email: 'olivia.grant@example.com',
    phone: '0161 555 0192',
    city: 'Manchester',
    country: 'UK',
    jobs: [
      {
        role: 'Senior Recruiter',
        org: 'Talent Bridge Ltd',
        start: { year: 2019, month: 3 },
        end: 'present',
        bullets: ['Fill 90 engineering roles a year for manufacturing clients.', 'Train three junior recruiters.'],
      },
      {
        role: 'Recruitment Consultant',
        org: 'Pennine Staffing',
        start: { year: 2015, month: 10 },
        end: { year: 2019, month: 2 },
        bullets: ['Built a temporary staffing desk from scratch.'],
      },
    ],
    education: [
      { qualification: 'BA', field: 'Business Studies', institution: 'University of Salford', end: { year: 2015 } },
    ],
    skills: ['Sourcing', 'Interviewing', 'Bullhorn', 'LinkedIn Recruiter'],
  },
  kwame: {
    name: 'Kwame Asante',
    email: 'kwame.asante@example.com',
    phone: '+44 7700 900456',
    city: 'Leicester',
    country: 'UK',
    jobs: [
      { role: 'Warehouse Operative', org: 'Northline Ltd', start: { year: 2018 }, end: { year: 2021 }, bullets: [] },
      { role: 'Team Leader', org: 'Midshire Distribution', start: { year: 2021 }, end: 'present', bullets: [] },
    ],
    education: [
      { qualification: 'Diploma', field: 'Logistics', institution: 'Leicester College', end: { year: 2017 } },
    ],
    skills: ['Forklift Operation', 'Stock Control', 'Health and Safety', 'Team Leadership'],
  },
  ines: {
    name: 'Inês Costa',
    email: 'ines.costa@example.com',
    phone: '+351 21 555 0133',
    city: 'Lisbon',
    country: 'Portugal',
    jobs: [
      {
        role: 'Content Marketing Specialist',
        org: 'Atlantico Travel',
        start: { year: 2020, month: 9 },
        end: 'present',
        bullets: [
          'Plan and write the company blog and newsletter, which grew from 4,000 to 25,000 subscribers in three years while keeping open rates above 40%.',
        ],
      },
      {
        role: 'Copywriter',
        org: 'Studio Tejo',
        start: { year: 2017, month: 5 },
        end: { year: 2020, month: 8 },
        bullets: [
          'Wrote web and campaign copy in Portuguese and English for twenty clients across tourism and retail.',
        ],
      },
    ],
    education: [
      {
        qualification: 'Licenciatura',
        field: 'Communication Sciences',
        institution: 'University of Lisbon',
        end: { year: 2017 },
      },
    ],
    skills: ['Copywriting', 'SEO', 'Email Marketing', 'WordPress'],
    languages: ['Portuguese', 'English', 'Spanish'],
  },
  helen: {
    name: 'Helen Park',
    email: 'helen.park@example.com',
    phone: '+1 503 555 0168',
    city: 'Portland',
    country: 'OR',
    jobs: [
      {
        role: 'Lecturer in Biology',
        org: 'University of Westland',
        start: { year: 2019 },
        end: 'present',
        bullets: ['Teach cell biology to 180 first-year students.', 'Supervise four master’s projects a year.'],
      },
      {
        role: 'Postdoctoral Researcher',
        org: 'Cascadia Institute of Science',
        start: { year: 2016 },
        end: { year: 2019 },
        bullets: ['Studied protein folding in yeast models.'],
      },
    ],
    education: [
      { qualification: 'PhD', field: 'Molecular Biology', institution: 'University of Oregon', end: { year: 2016 } },
    ],
    skills: ['Microscopy', 'CRISPR', 'R', 'Grant Writing'],
  },
  dmitri: {
    name: 'Dmitri Volkov',
    email: 'dmitri.volkov@example.com',
    phone: '+49 89 5550 2271',
    city: 'Munich',
    country: 'Germany',
    jobs: [
      {
        role: 'Mechanical Engineer',
        org: 'Isar Automotive GmbH',
        location: 'Munich',
        start: { year: 2018, month: 4 },
        end: 'present',
        bullets: ['Design gearbox housings in CATIA.', 'Run FEA checks before each prototype build.'],
      },
      {
        role: 'Graduate Engineer',
        org: 'Bavaria Motion AG',
        location: 'Augsburg',
        start: { year: 2016, month: 9 },
        end: { year: 2018, month: 3 },
        bullets: ['Supported test bench measurements.'],
      },
    ],
    education: [
      {
        qualification: 'MSc',
        field: 'Mechanical Engineering',
        institution: 'Technical University of Munich',
        end: { year: 2016 },
      },
    ],
    skills: ['CATIA', 'ANSYS', 'GD&T', 'Python'],
  },
  sara: {
    name: 'Sara Nilsson',
    email: 'sara.nilsson@example.com',
    phone: '+46 31 555 0145',
    city: 'Gothenburg',
    country: 'Sweden',
    headline: 'UX Researcher',
    jobs: [
      {
        role: 'UX Researcher',
        org: 'Volvia Mobility',
        start: { year: 2021, month: 1 },
        end: 'present',
        bullets: ['Run interviews and usability tests for the in-car app.', 'Share findings with six product teams.'],
      },
      {
        role: 'Research Assistant',
        org: 'Chalmers Design Lab',
        start: { year: 2018, month: 9 },
        end: { year: 2020, month: 12 },
        bullets: ['Recruited participants and analysed survey data.'],
      },
    ],
    education: [
      {
        qualification: 'MSc',
        field: 'Interaction Design',
        institution: 'Chalmers University of Technology',
        end: { year: 2020 },
      },
    ],
    skills: ['User Interviews', 'Usability Testing', 'Survey Design', 'Figma'],
  },
} satisfies Record<string, Person>;

/** Dates first on the job line ("Mar 2019 – Present | Senior Recruiter"), then "Company, City". */
function wordDatesFirst(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { style: 'Title' }),
      p(`${x.phone} | ${x.email} | ${x.city}`),
      p('Professional Experience', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        p(`${range(j, 'short')} | ${j.role}`, { bold: true }),
        p(`${j.org}, ${x.city}`),
        ...j.bullets.map((b) => p(b, { style: 'ListBullet', list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) => p(`${s.end.year} | ${schoolLine(s, ' in ')}, ${s.institution}`)),
      p('Skills', { style: 'Heading1' }),
      p(x.skills.join(', ')),
    ].join(''),
  );
}

/** A skills-based CV: key skills first as bullets, then one-line jobs with years in brackets. */
function wordSkillsBased(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { bold: true, size: 20 }),
      p(`${x.city}, ${x.country}`),
      p(`${x.phone} – ${x.email}`),
      p('Key Skills', { style: 'Heading1' }),
      ...x.skills.map((k) => p(k, { style: 'ListBullet', list: true })),
      p('Employment History', { style: 'Heading1' }),
      ...x.jobs.map((j) => p(`${j.role}, ${j.org} (${j.start.year}–${j.end === 'present' ? 'present' : j.end.year})`)),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) => p(`${schoolLine(s, ' in ')}, ${s.institution} (${s.end.year})`)),
    ].join(''),
  );
}

/** Headings with colons; each description is a paragraph that wraps onto a second line, without bullets. */
function pdfColonParagraphs(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  const line = (text: string, o: Partial<Item> = {}, gap = 13) => {
    out.push({ text, x: 50, y, size: 9.5, ...o });
    y += gap;
  };
  line(x.name, { size: 18, bold: true }, 24);
  line(`${x.email}  ·  ${x.phone}  ·  ${x.city}, ${x.country}`, {}, 22);
  line('EXPERIENCE:', { bold: true, size: 11 }, 17);
  for (const j of x.jobs) {
    out.push(
      { text: `${j.role} – ${j.org}`, x: 50, y, size: 9.5, bold: true },
      { text: range(j, 'short'), x: 450, y, size: 9.5 },
    );
    y += 13;
    for (const b of j.bullets) {
      // Wrapped by hand at a word boundary, as a PDF would show it.
      const words = b.split(' ');
      const half = Math.ceil(words.length * 0.6);
      line(words.slice(0, half).join(' '));
      if (words.length > half) line(words.slice(half).join(' '));
    }
    y += 8;
  }
  line('EDUCATION:', { bold: true, size: 11 }, 17);
  for (const s of x.education) line(`${schoolLine(s, ' in ')}, ${s.institution}, ${s.end.year}`, {}, 20);
  line('SKILLS:', { bold: true, size: 11 }, 17);
  line(x.skills.join(', '), {}, 20);
  if (x.languages) {
    line('LANGUAGES:', { bold: true, size: 11 }, 17);
    line(x.languages.join(', '));
  }
  return pdf(out);
}

/** An academic CV: "2019–present  Lecturer in Biology, University of Westland" as one piece of text. */
function pdfAcademic(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 50;
  const line = (text: string, o: Partial<Item> = {}, gap = 14) => {
    out.push({ text, x: 60, y, ...o });
    y += gap;
  };
  line('Curriculum Vitae', { size: 10, italics: true }, 16);
  line(x.name, { size: 20, bold: true }, 24);
  line(`${x.email} | ${x.phone} | ${x.city}, ${x.country}`, {}, 24);
  line('Academic Appointments', { size: 13, bold: true }, 18);
  for (const j of x.jobs) {
    line(`${j.start.year}–${j.end === 'present' ? 'present' : j.end.year}   ${j.role}, ${j.org}`, { bold: true });
    j.bullets.forEach((b) => line(`– ${b}`, { x: 80 }));
    y += 6;
  }
  line('Education', { size: 13, bold: true }, 18);
  for (const s of x.education) line(`${schoolLine(s, ' in ')}, ${s.institution}, ${s.end.year}`, {}, 20);
  line('Publications', { size: 13, bold: true }, 18);
  line('Park, H. and Lee, J. (2021). Folding kinetics in yeast. Journal of Cell Science, 134, 1–12.', {}, 20);
  line('Skills', { size: 13, bold: true }, 18);
  line(x.skills.join(', '));
  return pdf(out);
}

/** Each job in a small 2×2 table: [Role | Dates] / [Company | Location]. */
function wordJobTables(x: Person): Uint8Array {
  return docx(
    [
      p(x.name, { style: 'Title' }),
      p(`${x.email} · ${x.phone} · ${x.city}, ${x.country}`),
      p('Work Experience', { style: 'Heading1' }),
      ...x.jobs.flatMap((j) => [
        table([
          [p(j.role, { bold: true }), p(range(j, 'numeric', ' – '))],
          [p(j.org, { italic: true }), p(j.location ?? '')],
        ]),
        ...j.bullets.map((b) => p(b, { list: true })),
      ]),
      p('Education', { style: 'Heading1' }),
      ...x.education.map((s) =>
        para(run(`${schoolLine(s, ' in ')}, ${s.institution}`) + TAB + run(String(s.end.year))),
      ),
      p('Technical Skills', { style: 'Heading1' }),
      p(x.skills.join(' | ')),
    ].join(''),
  );
}

/** A banner "NAME — JOB TITLE", and a contact line with icon characters. */
function pdfBanner(x: Person): Promise<Uint8Array> {
  const out: Item[] = [];
  let y = 45;
  out.push({ text: `${x.name.toUpperCase()} — ${(x.headline ?? '').toUpperCase()}`, x: 50, y, size: 16, bold: true });
  y += 24;
  out.push({ text: `✉ ${x.email}   ✆ ${x.phone}   ⌂ ${x.city}, ${x.country}`, x: 50, y, size: 9 });
  y += 24;
  const heading = (t: string) => {
    out.push({ text: t, x: 50, y, size: 12, bold: true });
    y += 18;
  };
  heading('Work experience');
  for (const j of x.jobs) {
    out.push({ text: j.role, x: 50, y, bold: true }, { text: range(j, 'long'), x: 420, y, size: 9 });
    y += 13;
    out.push({ text: j.org, x: 50, y, italics: true });
    y += 13;
    for (const b of j.bullets) {
      out.push({ text: `› ${b}`, x: 56, y });
      y += 13;
    }
    y += 8;
  }
  heading('Education');
  for (const s of x.education) {
    out.push(
      { text: `${schoolLine(s, ' in ')} — ${s.institution}`, x: 50, y },
      { text: String(s.end.year), x: 420, y, size: 9 },
    );
    y += 18;
  }
  heading('Skills');
  out.push({ text: x.skills.join(' · '), x: 50, y });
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

export const HOLDOUT_2: CorpusCase[] = [
  make(
    'h2-word-dates-first',
    'Word, "Mar 2019 – Present | Senior Recruiter", then "Company, City"',
    'docx',
    P.olivia,
    wrap(wordDatesFirst),
  ),
  make(
    'h2-word-skills-based',
    'Word skills-based CV, one-line jobs "Role, Company (2018–2021)"',
    'docx',
    P.kwame,
    wrap(wordSkillsBased),
  ),
  make(
    'h2-pdf-colon-paragraphs',
    'Headings with colons, wrapped descriptions without bullets',
    'pdf',
    P.ines,
    pdfColonParagraphs,
  ),
  make(
    'h2-pdf-academic',
    'Academic CV, "2019–present  Lecturer in Biology, University of …"',
    'pdf',
    P.helen,
    pdfAcademic,
  ),
  make(
    'h2-word-job-tables',
    'Word, each job in a 2×2 table [Role | Dates] / [Company | Location]',
    'docx',
    P.dmitri,
    wrap(wordJobTables),
  ),
  make('h2-pdf-banner', 'Banner "NAME — JOB TITLE", contact line with icon characters', 'pdf', P.sara, pdfBanner),
];
