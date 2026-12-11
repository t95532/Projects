/**
 * TUNING set (Phase 9 M3): the job match analyzer and skills list are improved against these ads.
 * All employers and places are invented ("Example …").
 */
import { key, type AdCase } from './types.ts';

const { r, p, m } = key;

export const TUNING: readonly AdCase[] = [
  {
    id: 'staff-nurse-in',
    field: 'Healthcare',
    ad: `Staff Nurse – Medical/Surgical Ward
Example Care Hospital, Pune

About the role
You will provide safe, compassionate patient care on a 30-bed medical-surgical ward, working with doctors and the wider care team.

Key responsibilities
- Monitor vital signs and report changes to the duty doctor
- Administer medications and IV fluids as prescribed
- Perform wound dressing and maintain infection control standards
- Maintain accurate nursing documentation in the hospital EMR
- Educate patients and families before discharge

Requirements
- B.Sc Nursing or GNM with valid State Nursing Council registration
- Minimum 2 years' experience in a hospital setting
- Valid BLS certification
- Good communication skills in English and Hindi
- Ability to work rotating shifts and under pressure

Good to have
- ACLS certification
- Experience in a critical care or ICU environment will be an added advantage`,
    expect: [
      m('Patient Care'),
      m('Vital Signs Monitoring'),
      m('Medication Administration'),
      m('IV Therapy'),
      m('Wound Care'),
      m('Infection Control'),
      m('Clinical Documentation'),
      m('Electronic Health Records'),
      m('Patient Education'),
      r('Registered Nurse'),
      r('Basic Life Support'),
      r('Communication'),
      r('Working Under Pressure'),
      p('Advanced Cardiac Life Support'),
      p('Critical Care'),
    ],
    experience: ["2 years' experience"],
    ok: ['Empathy', 'Teamwork'],
  },
  {
    id: 'field-sales-fmcg',
    field: 'Sales',
    ad: `Area Sales Executive – FMCG
Example Foods Ltd, Lucknow

What you'll do
- Drive secondary sales through distributors and retailers in your territory
- Achieve monthly sales targets and grow numeric distribution
- Appoint new dealers and manage distributor relationships
- Prepare daily sales reports in Excel

What we're looking for
- Graduate with 1-3 years of experience in FMCG field sales
- Strong negotiation and relationship-building skills
- Knowledge of the local market; fluency in Hindi
- Own two-wheeler with a valid driving licence

Preferred
- Experience with a sales force automation app or CRM
- MBA in Marketing is a plus`,
    expect: [
      m('Channel Sales'),
      m('Sales Targets'),
      m('Excel'),
      r('Field Sales'),
      r('Negotiation'),
      r('Relationship Management'),
      r('Driving Licence'),
      p('CRM Software'),
    ],
    experience: ['1-3 years of experience'],
    ok: ['Sales', 'Territory Management'],
  },
  {
    id: 'accounts-executive-in',
    field: 'Finance',
    ad: `Accounts Executive
Example Traders Pvt Ltd, Ahmedabad

Responsibilities
- Maintain books of accounts in Tally ERP and post journal entries
- Handle accounts payable and accounts receivable
- Prepare monthly bank reconciliation statements
- File GST returns and deduct and deposit TDS on time
- Support statutory and internal audit

Required: B.Com/M.Com, 2+ years of experience in accounting, working knowledge of Tally and GST. Preferred: CA Inter, SAP FICO exposure.

Skills
- Advanced Excel (VLOOKUP, pivot tables)
- Good attention to detail`,
    expect: [
      r('Tally'),
      m('Bookkeeping'),
      m('Accounts Payable'),
      m('Accounts Receivable'),
      m('Bank Reconciliation'),
      r('GST'),
      m('TDS'),
      m('Auditing'),
      r('Accounting'),
      p('Chartered Accountant'),
      p('SAP'),
      r('Excel'),
      r('Attention to Detail'),
    ],
    experience: ['2+ years of experience'],
  },
  {
    id: 'pgt-maths-cbse',
    field: 'Education',
    ad: `PGT Mathematics (Senior Secondary)
Example Public School, Jaipur – CBSE affiliated

Role overview
Teach Mathematics to classes XI and XII following the CBSE curriculum.

Key responsibilities
- Prepare lesson plans and teaching aids
- Conduct regular assessments and track student progress
- Maintain classroom discipline and a positive learning environment
- Communicate with parents at PTMs

Eligibility
- M.Sc Mathematics with B.Ed (mandatory)
- CTET qualified preferred
- 3-5 years of teaching experience in a CBSE school
- Proficiency in using smart classes and Google Classroom
- Excellent communication and classroom management skills`,
    expect: [
      r('CBSE'),
      m('Lesson Planning'),
      m('Student Assessment'),
      m('Parent Communication'),
      r('B.Ed'),
      p('CTET'),
      r('Google Classroom'),
      r('Communication'),
      r('Classroom Management'),
    ],
    experience: ['3-5 years of teaching experience'],
  },
  {
    id: 'warehouse-supervisor',
    field: 'Operations',
    ad: `Warehouse Operations Supervisor
Example Logistics Co., Bhiwandi

The role
Lead a team of 25 associates across inbound, storage and outbound operations.

You will
- Plan daily shifts and supervise warehouse staff
- Ensure accurate inventory control through cycle counts
- Track KPIs such as order accuracy and dispatch TAT
- Enforce health and safety rules and 5S on the floor
- Coordinate with transporters for timely dispatch

You must have
- 4+ years of experience in warehouse operations
- Hands-on experience with a WMS and SAP MM
- Strong people management and problem-solving skills
- Proficiency in MS Excel

Nice to have
- Lean or Six Sigma Green Belt certification
- Forklift licence`,
    expect: [
      r('Team Management'),
      m('Inventory Management'),
      m('KPI Reporting'),
      m('Health and Safety'),
      m('5S'),
      r('Warehouse Management'),
      r('SAP'),
      r('Problem Solving'),
      r('Excel'),
      p('Lean Six Sigma'),
      p('Forklift Operation'),
    ],
    experience: ['4+ years of experience'],
    ok: ['Logistics'],
  },
  {
    id: 'contact-centre-uk',
    field: 'Customer service',
    ad: `Customer Service Advisor
Example Energy, Leeds (hybrid)

About the job
You'll be the first point of contact for our customers by phone, email and live chat.

What you'll be doing
- Handling inbound calls and resolving billing queries
- Logging every interaction in our CRM (Salesforce Service Cloud)
- Dealing with complaints calmly and escalating where needed
- Meeting quality and call-handling targets

What we need from you
- Previous experience in a contact centre or customer-facing role
- Excellent verbal and written communication
- Confident using Microsoft Office
- Able to multitask and stay calm under pressure
- Strong attention to detail

Desirable
- Experience in the energy sector
- Knowledge of Zendesk`,
    expect: [
      m('Customer Service'),
      m('Call Handling'),
      m('CRM Software'),
      m('Salesforce'),
      m('Complaint Handling'),
      r('Communication'),
      r('Microsoft Office'),
      r('Multitasking'),
      r('Working Under Pressure'),
      r('Attention to Detail'),
      p('Zendesk'),
    ],
    experience: [],
  },
  {
    id: 'digital-marketing-exec',
    field: 'Marketing',
    ad: `Digital Marketing Executive
Example Travel Co., Bengaluru

Responsibilities
- Plan and run campaigns on Google Ads and Meta
- Manage our social media calendar and community
- Improve organic traffic through on-page SEO
- Track performance in Google Analytics and report weekly

Requirements
- 1-2 years of experience in digital marketing
- Hands-on experience with Google Ads and Meta Ads Manager
- Working knowledge of SEO and keyword research
- Good copywriting skills

Nice to have
- Experience with email marketing tools such as Mailchimp
- Basic design skills in Canva`,
    expect: [
      r('Google Ads'),
      r('Social Media Marketing'),
      r('SEO'),
      m('Google Analytics'),
      r('Digital Marketing'),
      r('Copywriting'),
      p('Email Marketing'),
      p('Canva'),
    ],
    experience: ['1-2 years of experience'],
    ok: ['Keyword Research'],
  },
  {
    id: 'data-analyst-fintech',
    field: 'Technology',
    ad: `Data Analyst
Example Fintech, Gurugram

What you'll do
- Build dashboards in Power BI for the risk and collections teams
- Write SQL to pull and clean data from our warehouse
- Run ad-hoc analyses and A/B tests with product managers

Qualifications
- 2+ years of experience in data analysis
- Required: SQL and Excel. Preferred: Python (pandas), Tableau
- Good understanding of statistics
- Strong stakeholder management and presentation skills`,
    expect: [
      m('Power BI'),
      r('SQL'),
      m('A/B Testing'),
      r('Data Analysis'),
      r('Excel'),
      p('Python'),
      p('Pandas'),
      p('Tableau'),
      r('Statistics'),
      r('Stakeholder Management'),
      r('Presentation Skills'),
    ],
    experience: ['2+ years of experience'],
    ok: ['Data Visualization'],
  },
];
