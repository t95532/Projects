/**
 * Invented people for the import accuracy test set (Phase 9 milestone 2). Each is the answer key for one test
 * resume: the files are built from these values in other tools' typical layouts (layouts.ts), read back through the
 * real import path and scored field by field (score.ts). No real person's data.
 */
export type YearMonth = { year: number; month?: number | undefined };
export type Job = {
  role: string;
  org: string;
  location?: string;
  start: YearMonth;
  end: YearMonth | 'present';
  bullets: string[];
};
export type School = { qualification: string; field?: string; institution: string; location?: string; end: YearMonth };
export type Person = {
  name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  link?: string;
  headline?: string;
  summary?: string;
  jobs: Job[];
  education: School[];
  skills: string[];
  certifications?: string[];
  languages?: string[];
};

export const PEOPLE = {
  nadia: {
    name: 'Nadia Petrova',
    email: 'nadia.petrova@example.com',
    phone: '+44 20 7946 0321',
    city: 'Leeds',
    country: 'United Kingdom',
    summary: 'Financial analyst with seven years in budgeting, forecasting and month-end reporting.',
    jobs: [
      {
        role: 'Senior Financial Analyst',
        org: 'Northgate Retail Group',
        start: { year: 2021, month: 4 },
        end: 'present',
        bullets: [
          'Rebuilt the annual budget model, cutting preparation time from six weeks to three.',
          'Led monthly variance reviews with twelve store managers.',
        ],
      },
      {
        role: 'Financial Analyst',
        org: 'Calder Logistics',
        start: { year: 2017, month: 9 },
        end: { year: 2021, month: 3 },
        bullets: ['Automated the weekly cash report in Excel and Power BI.', 'Prepared board packs every quarter.'],
      },
    ],
    education: [
      { qualification: 'BSc', field: 'Accounting and Finance', institution: 'University of York', end: { year: 2017 } },
    ],
    skills: ['Financial Modelling', 'Excel', 'Power BI', 'SQL', 'Forecasting'],
  },
  daniel: {
    name: 'Daniel Okafor',
    email: 'daniel.okafor@example.com',
    phone: '(555) 201-7788',
    city: 'Austin',
    country: 'TX',
    jobs: [
      {
        role: 'Registered Nurse',
        org: 'Hillcrest Medical Center',
        location: 'Austin, TX',
        start: { year: 2020, month: 6 },
        end: 'present',
        bullets: [
          'Care for five to six patients per shift on a 32-bed medical-surgical unit.',
          'Administer medications and IV therapy; document care in Epic.',
          'Precept newly hired nurses during their first eight weeks.',
        ],
      },
      {
        role: 'Patient Care Technician',
        org: 'Bluebonnet Community Hospital',
        location: 'Round Rock, TX',
        start: { year: 2018, month: 1 },
        end: { year: 2020, month: 5 },
        bullets: [
          'Recorded vital signs and supported patient mobility.',
          'Kept rooms stocked and ready for admissions.',
        ],
      },
    ],
    education: [
      {
        qualification: 'Bachelor of Science',
        field: 'Nursing',
        institution: 'Lone Star State University',
        end: { year: 2020 },
      },
    ],
    skills: ['Patient Assessment', 'Medication Administration', 'IV Therapy', 'Epic', 'Wound Care'],
    certifications: ['RN License (Texas)', 'BLS', 'ACLS'],
  },
  maria: {
    name: 'Maria Lopez',
    email: 'maria.lopez@example.com',
    phone: '+1 415 555 0100',
    city: 'San Francisco',
    country: 'CA',
    headline: 'Product Designer',
    jobs: [
      {
        role: 'Product Designer',
        org: 'Brightleaf Apps',
        start: { year: 2021, month: 3 },
        end: 'present',
        bullets: ['Led the redesign of onboarding, raising activation by 12%.', 'Ran thirty usability studies a year.'],
      },
      {
        role: 'UX Designer',
        org: 'Studio Nine',
        start: { year: 2018, month: 7 },
        end: { year: 2021, month: 2 },
        bullets: ['Designed a mobile banking app used by 200,000 people.', 'Built the studio design system in Figma.'],
      },
    ],
    education: [
      { qualification: 'BFA', field: 'Interaction Design', institution: 'Pacific College of Art', end: { year: 2018 } },
    ],
    skills: ['Figma', 'User Research', 'Prototyping', 'Design Systems', 'Accessibility'],
    languages: ['English', 'Spanish'],
  },
  ethan: {
    name: 'Ethan Brooks',
    email: 'ethan.brooks@example.com',
    phone: '(555) 732-4410',
    city: 'Denver',
    country: 'CO',
    jobs: [
      {
        role: 'Account Executive',
        org: 'Summit CRM',
        start: { year: 2020, month: 6 },
        end: 'present',
        bullets: [
          'Closed $1.8M in new annual revenue in 2023, 124% of quota.',
          'Built pipeline through cold calling and referrals.',
        ],
      },
      {
        role: 'Sales Development Representative',
        org: 'Peakline Software',
        start: { year: 2018, month: 2 },
        end: { year: 2020, month: 5 },
        bullets: ['Booked 40 qualified meetings a month for three account executives.'],
      },
    ],
    education: [
      { qualification: 'BA', field: 'Communication', institution: 'Front Range University', end: { year: 2017 } },
    ],
    skills: ['Salesforce', 'Negotiation', 'Pipeline Management', 'Forecasting', 'HubSpot'],
  },
  grace: {
    name: 'Grace Mensah',
    email: 'grace.mensah@example.com',
    phone: '+233 24 555 0199',
    city: 'Accra',
    country: 'Ghana',
    jobs: [
      {
        role: 'Senior Accountant',
        org: 'Volta Agro Exports',
        location: 'Accra',
        start: { year: 2018, month: 1 },
        end: 'present',
        bullets: ['Close the books monthly for three companies.', 'Prepare VAT and corporate tax returns.'],
      },
      {
        role: 'Accounts Assistant',
        org: 'Coastline Freight',
        location: 'Tema',
        start: { year: 2015, month: 3 },
        end: { year: 2017, month: 12 },
        bullets: ['Reconciled bank accounts and supplier statements every week.'],
      },
    ],
    education: [
      { qualification: 'BCom', field: 'Accounting', institution: 'University of Cape Coast', end: { year: 2014 } },
    ],
    skills: ['IFRS', 'QuickBooks', 'Sage', 'Excel', 'Tax Compliance', 'Payroll'],
    certifications: ['ACCA'],
  },
  sofia: {
    name: 'Sofia Romano',
    email: 'sofia.romano@example.com',
    phone: '+39 02 5550 1234',
    city: 'Milan',
    country: 'Italy',
    summary: 'Primary school teacher with ten years of classroom experience and a focus on literacy.',
    jobs: [
      {
        role: 'Primary Teacher',
        org: 'International School of Milan North',
        start: { year: 2016, month: 9 },
        end: 'present',
        bullets: [
          'Teach a class of 24 pupils aged seven to eight.',
          'Coordinate the reading programme for Years 2 and 3.',
        ],
      },
      {
        role: 'Teaching Assistant',
        org: 'Scuola Primaria Verdi',
        start: { year: 2013, month: 9 },
        end: { year: 2016, month: 7 },
        bullets: ['Supported pupils with additional learning needs.'],
      },
    ],
    education: [
      { qualification: 'Laurea', field: 'Primary Education', institution: 'University of Milan', end: { year: 2013 } },
    ],
    skills: ['Lesson Planning', 'Classroom Management', 'Literacy', 'Google Classroom'],
    languages: ['Italian', 'English'],
  },
  aiko: {
    name: 'Aiko Tanaka',
    email: 'aiko.tanaka@example.com',
    phone: '+81 3 5550 7788',
    city: 'Tokyo',
    country: 'Japan',
    headline: 'Marketing Manager',
    summary: 'Marketing manager who grows brands with data-driven campaigns.',
    jobs: [
      {
        role: 'Marketing Manager',
        org: 'Sakura Cosmetics',
        start: { year: 2019, month: 4 },
        end: 'present',
        bullets: [
          'Grew online sales by 35% in two years.',
          'Managed a team of four and a yearly budget of 60 million yen.',
        ],
      },
      {
        role: 'Marketing Specialist',
        org: 'Kumo Travel',
        start: { year: 2016, month: 4 },
        end: { year: 2019, month: 3 },
        bullets: ['Ran search and social campaigns across Japan and Korea.'],
      },
    ],
    education: [{ qualification: 'BA', field: 'Economics', institution: 'Keio University', end: { year: 2016 } }],
    skills: ['Google Analytics', 'SEO', 'Content Strategy', 'Market Research'],
    languages: ['Japanese', 'English', 'Korean'],
  },
  omar: {
    name: 'Omar Haddad',
    email: 'omar.haddad@example.com',
    phone: '+971 4 555 0147',
    city: 'Dubai',
    country: 'UAE',
    headline: 'Data Analyst',
    jobs: [
      {
        role: 'Data Analyst',
        org: 'Gulf Retail Holdings',
        start: { year: 2020, month: 2 },
        end: 'present',
        bullets: ['Built Tableau dashboards for 80 stores.', 'Wrote SQL pipelines that replaced manual reports.'],
      },
      {
        role: 'Junior Analyst',
        org: 'Desert Star Telecom',
        start: { year: 2018, month: 8 },
        end: { year: 2020, month: 1 },
        bullets: ['Analysed churn with Python and presented findings monthly.'],
      },
    ],
    education: [
      { qualification: 'BSc', field: 'Statistics', institution: 'American University of Sharjah', end: { year: 2018 } },
    ],
    skills: ['SQL', 'Python', 'Tableau', 'Excel', 'Statistics'],
  },
  wei: {
    name: 'Wei Zhang',
    email: 'wei.zhang@example.com',
    phone: '555-019-2834',
    city: 'Seattle',
    country: 'WA',
    link: 'github.com/weizhang-dev',
    jobs: [
      {
        role: 'Software Engineer',
        org: 'Cascade Cloud',
        location: 'Seattle, WA',
        start: { year: 2021, month: 7 },
        end: 'present',
        bullets: [
          'Built a TypeScript service handling 3 million requests a day.',
          'Cut build times by 40% by moving CI to cached containers.',
        ],
      },
      {
        role: 'Software Engineering Intern',
        org: 'Rainier Robotics',
        location: 'Redmond, WA',
        start: { year: 2020, month: 6 },
        end: { year: 2020, month: 9 },
        bullets: ['Wrote a Python tool that labels sensor data three times faster.'],
      },
    ],
    education: [
      {
        qualification: 'B.S.',
        field: 'Computer Science',
        institution: 'Evergreen Technical University',
        location: 'Seattle, WA',
        end: { year: 2021, month: 5 },
      },
    ],
    skills: ['TypeScript', 'Python', 'Go', 'PostgreSQL', 'Docker', 'Kubernetes'],
  },
  lena: {
    name: 'Lena Fischer',
    email: 'lena.fischer@example.com',
    phone: '+49 30 5550 4411',
    city: 'Berlin',
    country: 'Germany',
    jobs: [
      {
        role: 'Operations Manager',
        org: 'Spree Logistics GmbH',
        start: { year: 2019, month: 1 },
        end: 'present',
        bullets: [
          'Run a warehouse team of 45 across two shifts.',
          'Reduced picking errors by 30% with new scanning routines.',
        ],
      },
      {
        role: 'Shift Supervisor',
        org: 'Havel Distribution',
        start: { year: 2015, month: 5 },
        end: { year: 2018, month: 12 },
        bullets: ['Planned staff rotas and safety briefings for 20 employees.'],
      },
    ],
    education: [
      {
        qualification: 'Bachelor of Arts',
        field: 'Business Administration',
        institution: 'Berlin School of Economics',
        end: { year: 2015 },
      },
    ],
    skills: ['Lean Management', 'SAP', 'Inventory Control', 'Team Leadership'],
    languages: ['German', 'English'],
  },
} satisfies Record<string, Person>;
