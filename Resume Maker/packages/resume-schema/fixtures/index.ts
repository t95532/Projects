/**
 * SYNTHETIC test fixtures. All people, employers and contact details are invented.
 * Never replace these with real resumes.
 */
import type { Bullet, ResumeDocument } from '../src/types.ts';
import { DEFAULT_SETTINGS } from '../src/types.ts';

let seq = 0;
const id = (p: string) => `${p}-${(++seq).toString().padStart(4, '0')}`;
const b = (text: string): Bullet => ({ id: id('b'), origin: 'user', content: [{ type: 'text', text }] });

function doc(partial: Pick<ResumeDocument, 'title' | 'basics' | 'sections'> & Partial<ResumeDocument>): ResumeDocument {
  return {
    schemaVersion: 1,
    id: id('resume'),
    templateId: 'ats-standard',
    settings: { ...DEFAULT_SETTINGS },
    revision: 1,
    createdAt: '2026-11-21T00:00:00.000Z',
    updatedAt: '2026-11-21T00:00:00.000Z',
    ...partial,
  };
}

// ── 1. Short: fresher, should fit on one page ──────────────────────
export const shortFresher: ResumeDocument = doc({
  title: 'Fresher – Software Engineer',
  basics: {
    fullName: 'Aarav Mehta',
    headline: 'Computer Science Graduate',
    email: 'aarav.mehta@example.com',
    phone: '+91 98765 43210',
    location: { city: 'Pune', country: 'India' },
    links: [
      { id: id('l'), label: 'LinkedIn', url: 'https://www.linkedin.com/in/aarav-mehta-example' },
      { id: id('l'), label: 'GitHub', url: 'https://github.com/aarav-example' },
    ],
  },
  sections: [
    {
      id: id('s'),
      kind: 'summary',
      visible: true,
      origin: 'user',
      content: [
        {
          type: 'text',
          text: 'Computer Science graduate with internship experience building REST APIs in Java and Spring Boot. Comfortable with SQL, Git and Agile teamwork; looking for a backend engineering role.',
        },
      ],
    },
    {
      id: id('s'),
      kind: 'education',
      visible: true,
      items: [
        {
          id: id('e'),
          institution: 'Savitribai Phule Pune University',
          qualification: 'B.E.',
          field: 'Computer Engineering',
          location: 'Pune',
          dates: { start: { year: 2022, month: 7 }, end: { year: 2026, month: 5 } },
          grade: 'CGPA 8.4 / 10',
          bullets: [],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'experience',
      visible: true,
      items: [
        {
          id: id('x'),
          role: 'Software Engineering Intern',
          organization: 'Northwind Analytics',
          location: 'Pune',
          employmentType: 'internship',
          dates: { start: { year: 2025, month: 6 }, end: { year: 2025, month: 12 } },
          bullets: [
            b('Built three REST endpoints in Spring Boot for the reporting service, covered by JUnit tests.'),
            b('Reduced a slow SQL report query from 9 s to 1.2 s by adding a composite index.'),
          ],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'projects',
      visible: true,
      items: [
        {
          id: id('p'),
          name: 'Campus Event Planner',
          url: 'https://github.com/aarav-example/event-planner',
          technologies: ['React', 'Node.js', 'PostgreSQL'],
          bullets: [b('Web app used by 4 student clubs to schedule events and track RSVPs.')],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'technicalSkills',
      visible: true,
      groups: [
        { id: id('g'), name: 'Languages', skills: ['Java', 'JavaScript', 'SQL', 'Python'] },
        { id: id('g'), name: 'Tools', skills: ['Spring Boot', 'React', 'Git', 'Docker'] },
      ],
    },
    {
      id: id('s'),
      kind: 'languages',
      visible: true,
      items: [
        { id: id('lang'), language: 'English', proficiency: 'fluent' },
        { id: id('lang'), language: 'Hindi', proficiency: 'native' },
        { id: id('lang'), language: 'Marathi', proficiency: 'native' },
      ],
    },
  ],
});

// ── 2. Long: senior professional, must flow across 3+ pages ────────
const longRoles: [string, string, number, number | 'present'][] = [
  ['Director of Data Engineering', 'Contoso Retail', 2021, 'present'],
  ['Senior Data Engineering Manager', 'Fabrikam Payments', 2017, 2021],
  ['Lead Data Engineer', 'Tailspin Logistics', 2014, 2017],
  ['Senior Data Engineer', 'Litware Health', 2011, 2014],
  ['Data Engineer', 'Adventure Works', 2008, 2011],
];
const longBulletBank = [
  'Led a team of 14 engineers across three squads delivering the company-wide data platform on AWS, serving 120 internal analysts.',
  'Migrated 300+ legacy ETL jobs from on-premise Informatica to dbt and Airflow, cutting nightly batch time from 7 hours to 95 minutes.',
  'Introduced data contracts and automated quality checks, reducing downstream reporting incidents by 60% year over year.',
  'Partnered with finance and product leadership to define 40 certified business metrics with a single semantic layer.',
  'Owned an annual cloud budget of USD 2.1M and reduced spend by 23% through storage tiering and warehouse right-sizing.',
  'Hired and mentored 9 engineers, 4 of whom were promoted to senior or lead roles within two years.',
  'Designed a streaming ingestion pipeline on Kafka processing 1.5 billion events per day with exactly-once delivery guarantees.',
];
export const longSenior: ResumeDocument = doc({
  title: 'Senior – Data Engineering Leader',
  templateId: 'professional-two-column',
  basics: {
    fullName: 'Priya Raghavan',
    headline: 'Director of Data Engineering',
    email: 'priya.raghavan@example.com',
    phone: '+91 99887 66554',
    location: { city: 'Bengaluru', region: 'Karnataka', country: 'India' },
    links: [{ id: id('l'), label: 'LinkedIn', url: 'https://www.linkedin.com/in/priya-raghavan-example' }],
  },
  sections: [
    {
      id: id('s'),
      kind: 'summary',
      visible: true,
      origin: 'user',
      content: [
        {
          type: 'text',
          text: 'Data engineering leader with 18 years of experience building analytics platforms for retail, payments and healthcare. Known for turning fragile pipelines into reliable, well-governed data products and for growing high-performing engineering teams.',
        },
      ],
    },
    {
      id: id('s'),
      kind: 'experience',
      visible: true,
      items: longRoles.map(([role, org, start, end]) => ({
        id: id('x'),
        role,
        organization: org,
        location: 'Bengaluru',
        dates: {
          start: { year: start, month: 4 },
          end: end === 'present' ? ('present' as const) : { year: end, month: 3 },
        },
        bullets: longBulletBank.map((t) => b(t)),
      })),
    },
    {
      id: id('s'),
      kind: 'education',
      visible: true,
      items: [
        {
          id: id('e'),
          institution: 'Indian Institute of Science',
          qualification: 'M.Tech',
          field: 'Computational Science',
          dates: { start: { year: 2006 }, end: { year: 2008 } },
          bullets: [],
        },
        {
          id: id('e'),
          institution: 'National Institute of Technology, Tiruchirappalli',
          qualification: 'B.Tech',
          field: 'Computer Science',
          dates: { start: { year: 2002 }, end: { year: 2006 } },
          bullets: [],
        },
        {
          id: id('e'),
          institution: 'Indian School of Business',
          qualification: 'Executive Certificate',
          field: 'Leadership',
          dates: { start: { year: 2019 }, end: { year: 2019 } },
          bullets: [],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'technicalSkills',
      visible: true,
      groups: [
        { id: id('g'), name: 'Platforms', skills: ['AWS', 'Snowflake', 'Databricks', 'Kafka', 'Airflow', 'dbt'] },
        { id: id('g'), name: 'Languages', skills: ['Python', 'SQL', 'Scala', 'Java'] },
        { id: id('g'), name: 'Practices', skills: ['Data governance', 'Data contracts', 'FinOps', 'Data mesh'] },
      ],
    },
    {
      id: id('s'),
      kind: 'softSkills',
      visible: true,
      groups: [
        {
          id: id('g'),
          skills: ['Stakeholder management', 'Hiring and mentoring', 'Budget ownership', 'Executive communication'],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'certifications',
      visible: true,
      items: [
        {
          id: id('c'),
          name: 'AWS Certified Data Engineer – Associate',
          issuer: 'Amazon Web Services',
          date: { year: 2024, month: 2 },
        },
        { id: id('c'), name: 'SnowPro Core Certification', issuer: 'Snowflake', date: { year: 2022, month: 9 } },
      ],
    },
    {
      id: id('s'),
      kind: 'achievements',
      visible: true,
      items: [
        {
          id: id('a'),
          title: 'Contoso Leadership Award',
          date: { year: 2023 },
          description: [
            { type: 'text', text: 'Recognised for delivering the unified customer data platform ahead of schedule.' },
          ],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'publications',
      visible: true,
      items: [
        {
          id: id('pub'),
          title: 'Practical Data Contracts at Scale',
          publisher: 'DataEngConf India',
          date: { year: 2024, month: 8 },
        },
      ],
    },
    {
      id: id('s'),
      kind: 'volunteer',
      visible: true,
      items: [
        {
          id: id('v'),
          role: 'Mentor',
          organization: 'Women in Data Bengaluru',
          dates: { start: { year: 2018 }, end: 'present' },
          bullets: [b('Mentor 6 early-career engineers per year through a structured 12-week programme.')],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'languages',
      visible: true,
      items: [
        { id: id('lang'), language: 'English', proficiency: 'fluent' },
        { id: id('lang'), language: 'Tamil', proficiency: 'native' },
        { id: id('lang'), language: 'Kannada', proficiency: 'professional' },
      ],
    },
  ],
});

// ── 3. Edge cases ──────────────────────────────────────────────────
export const edgeCases: ResumeDocument = doc({
  title: 'Edge cases',
  basics: {
    fullName: 'Zoë Fernandes-Bhattacharya',
    headline: 'Product Analyst – Payments & Growth',
    email: 'zoe.fernandes.bhattacharya.long.address@example-company-domain.co.in',
    phone: '+44 20 7946 0958',
    location: { city: 'São Paulo', country: 'Brazil' },
    links: [
      {
        id: id('l'),
        label: 'Portfolio',
        url: 'https://portfolio.example.com/zoe-fernandes-bhattacharya/case-studies/payments-growth-experiments-2025?ref=resume&utm_source=applymate',
      },
    ],
  },
  sections: [
    // hidden section: must NOT appear in output
    {
      id: id('s'),
      kind: 'summary',
      visible: false,
      origin: 'user',
      content: [{ type: 'text', text: 'HIDDEN SUMMARY SHOULD NOT RENDER' }],
    },
    // empty section: must NOT produce a heading
    { id: id('s'), kind: 'certifications', visible: true, items: [] },
    {
      id: id('s'),
      kind: 'experience',
      visible: true,
      title: 'Experience',
      items: [
        {
          id: id('x'),
          role: 'Product Analyst',
          organization: 'Café Pagamentos Ltda.',
          location: 'São Paulo',
          dates: { start: { year: 2023, month: 1 }, end: 'present' },
          bullets: [
            {
              id: id('b'),
              origin: 'user',
              content: [
                { type: 'text', text: 'Ran ' },
                { type: 'text', text: '42 A/B experiments', bold: true },
                {
                  type: 'text',
                  text: ' on checkout; the winning variant raised conversion by 3.1% and added ₹4.2 crore in annual revenue. See the ',
                },
                { type: 'link', text: 'public write-up', href: 'https://blog.example.com/checkout-experiments' },
                { type: 'text', text: '.' },
              ],
            },
            b(
              'Built a self-serve experimentation dashboard in Looker that product managers now use weekly; it replaced a manual spreadsheet process that previously took two analysts roughly three days every month to compile, reconcile and distribute, and it introduced consistent guardrail metrics (refund rate, latency, chargebacks) so that teams could no longer ship a variant that improved conversion while quietly harming customer trust or payment reliability in ways that only surfaced weeks later in finance reconciliation reports.',
            ),
            b(
              'Supercalifragilisticexpialidociousunbreakabletokenwithoutanyspacesthatmustwrapsafelyinsidethecolumnwithoutoverflowingthemargin.',
            ),
          ],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'custom',
      visible: true,
      title: 'Speaking',
      items: [
        {
          id: id('cu'),
          title: 'Naïve Bayes in Production — “What We Got Wrong”',
          subtitle: 'PyCon Brasil',
          dates: { start: { year: 2024, month: 10 } },
          bullets: [],
        },
      ],
    },
    {
      id: id('s'),
      kind: 'technicalSkills',
      visible: true,
      groups: [
        {
          id: id('g'),
          skills: ['SQL', 'Python', 'Looker', 'BigQuery', 'Statistics', 'A/B testing', 'C#', 'C++', '.NET'],
        },
      ],
    },
  ],
});

export const allFixtures = { shortFresher, longSenior, edgeCases } as const;
export type FixtureName = keyof typeof allFixtures;
export const FIXTURE_NAMES = ['shortFresher', 'longSenior', 'edgeCases'] as const satisfies readonly FixtureName[];
