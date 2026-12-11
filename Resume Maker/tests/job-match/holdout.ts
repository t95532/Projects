/**
 * HELD-OUT set (Phase 9 M3): written together with the tuning set, before any change to the analyzer or the
 * skills list, and NOT used to improve them. Its first run after the changes is the honest estimate for unseen
 * ads (both sets were written by the same author, so it is still somewhat optimistic).
 * All employers and places are invented ("Example …").
 */
import { key, type AdCase } from './types.ts';

const { r, p, m } = key;

export const HELD_OUT: readonly AdCase[] = [
  {
    id: 'icu-nurse-us',
    field: 'Healthcare',
    ad: `Registered Nurse – ICU (Night Shift)
Example Regional Medical Center

Position Summary
Provides direct care to critically ill adult patients in a 20-bed intensive care unit.

Essential Functions
- Performs head-to-toe patient assessments every shift
- Titrates vasoactive drips and manages ventilated patients
- Documents care accurately in Epic
- Collaborates with physicians, respiratory therapists and pharmacists

Minimum Qualifications
- Current RN license in the state
- BLS and ACLS certification required
- 1 year of acute care experience

Preferred Qualifications
- BSN degree
- CCRN certification
- PALS`,
    expect: [
      m('Critical Care'),
      m('Patient Assessment'),
      m('Electronic Health Records'),
      m('Clinical Documentation'),
      m(['Teamwork', 'Collaboration']),
      m('Ventilator Management'),
      r('Registered Nurse'),
      r('Basic Life Support'),
      r('Advanced Cardiac Life Support'),
      p(['BSN', 'Bachelor of Science in Nursing']),
      p(['CCRN', 'Critical Care Registered Nurse']),
      p('Pediatric Advanced Life Support'),
    ],
    experience: ['1 year of acute care experience'],
    ok: ['Patient Care'],
  },
  {
    id: 'sdr-saas',
    field: 'Sales',
    ad: `Sales Development Representative
Example Cloud Software, Austin TX

What you'll do
- Prospect into mid-market accounts through cold calls, emails and LinkedIn
- Qualify inbound leads and book meetings for Account Executives
- Keep HubSpot up to date with every activity
- Consistently hit your monthly quota

About you
- 0-2 years of experience in B2B sales or a customer-facing role
- Resilient, coachable and comfortable with rejection
- Excellent written and verbal communication skills
- Bonus: experience selling SaaS`,
    expect: [
      m('Prospecting'),
      m('Cold Calling'),
      m('Lead Generation'),
      m('CRM Software'),
      m('Sales Targets'),
      r('B2B Sales'),
      r('Communication'),
      p(['SaaS Sales', 'SaaS']),
    ],
    experience: ['0-2 years of experience'],
    ok: ['Sales', 'Business Development'],
  },
  {
    id: 'fpa-analyst-uk',
    field: 'Finance',
    ad: `Financial Analyst (FP&A)
Example Manufacturing plc, Birmingham

Main duties
- Lead the monthly budgeting and forecasting cycle for two business units
- Produce variance analysis and management accounts for the leadership team
- Build and maintain financial models in Excel
- Support the month-end close and year-end audit

Skills and experience
- Part-qualified or qualified ACCA/CIMA
- At least 3 years' experience in an FP&A or management accounting role
- Advanced Excel; experience with Power BI would be beneficial
- Strong analytical skills and an eye for detail
- Knowledge of IFRS is desirable`,
    expect: [
      m('Budgeting'),
      m('Forecasting'),
      m('Variance Analysis'),
      r('Management Accounting'),
      m('Financial Modelling'),
      r('Excel'),
      m('Month-end Close'),
      m('Auditing'),
      r('ACCA'),
      r('CIMA'),
      p('Power BI'),
      r('Analytical Skills'),
      r('Attention to Detail'),
      p('IFRS'),
    ],
    experience: ["3 years' experience"],
    ok: ['Accounting', 'Leadership', 'Financial Analysis'],
  },
  {
    id: 'online-english-tutor',
    field: 'Education',
    ad: `Online English Teacher (Part-time)
Example Learning Platform

Responsibilities
- Teach one-to-one and small-group English lessons to learners aged 6-16
- Plan engaging lessons using our curriculum and your own materials
- Give feedback to parents after each course
- Assess learners' speaking level and track their progress

Requirements
- Bachelor's degree in any subject
- TEFL, TESOL or CELTA certificate (120 hours minimum)
- Native or near-native English (C2)
- Stable internet connection and a quiet teaching space
- Experience teaching children online is an advantage`,
    expect: [m('Lesson Planning'), m('Parent Communication'), m('Student Assessment'), r('TEFL'), p('Online Teaching')],
    experience: [],
  },
  {
    id: 'procurement-officer',
    field: 'Operations',
    ad: `Procurement Officer
Example Infrastructure Ltd, Chennai

Job purpose
Buy materials and services at the best total cost while meeting quality and delivery needs.

Key tasks
- Raise purchase orders in SAP and follow up with suppliers
- Evaluate vendors, negotiate prices and payment terms
- Maintain the approved vendor list and supplier performance records
- Coordinate with stores on stock levels and material planning

Requirements
- Diploma or degree in Engineering or Supply Chain
- 3+ years in procurement or purchasing
- Good negotiation and vendor management skills
- Working knowledge of MS Office and SAP MM
- Knowledge of import procedures will be an added advantage`,
    expect: [
      r('Procurement'),
      r('SAP'),
      r('Vendor Management'),
      r('Negotiation'),
      r('Microsoft Office'),
      m('Inventory Management'),
      p('Import/Export'),
    ],
    experience: ['3+ years in procurement'],
    ok: ['Supply Chain'],
  },
  {
    id: 'support-specialist-saas',
    field: 'Customer service',
    ad: `Customer Support Specialist
Example HR Software

Your day to day
- Answer customer questions via email and chat in Freshdesk
- Troubleshoot issues and write clear help-centre articles
- Spot patterns in tickets and share them with the product team

Must-haves
- 1+ year in a customer support or helpdesk role
- Excellent written English and an empathetic tone
- Strong problem-solving skills and patience
- Comfortable learning new software quickly

Nice-to-haves
- Experience with SQL or basic HTML
- Knowledge of HR or payroll processes`,
    expect: [
      m('Freshdesk'),
      m('Troubleshooting'),
      r('Customer Service'),
      r('Empathy'),
      r('Problem Solving'),
      p('SQL'),
      p('HTML'),
      p('Payroll'),
    ],
    experience: ['1+ year in a customer support'],
    ok: ['Communication', 'Content Writing'],
  },
  {
    id: 'content-marketing-d2c',
    field: 'Marketing',
    ad: `Content Marketing Manager
Example Wellness Brand, Mumbai

What you'll own
- Our content calendar across blog, newsletter and Instagram
- Writing and editing long-form articles optimised for search
- Briefing freelance writers and designers
- Reporting on traffic and engagement in GA4

Who you are
- 4-6 years of experience in content marketing, ideally in D2C
- A sharp editor with excellent English
- Solid grasp of SEO fundamentals
- Experience with WordPress or a similar CMS
- Familiarity with HubSpot or Klaviyo is a plus`,
    expect: [
      m('Email Marketing'),
      m('Social Media Marketing'),
      m(['Content Writing', 'Copywriting']),
      m('Google Analytics'),
      r('Content Marketing'),
      r('Editing'),
      r('SEO'),
      r('WordPress'),
      p(['Marketing Automation', 'CRM Software', 'HubSpot']),
    ],
    experience: ['4-6 years of experience'],
  },
  {
    id: 'devops-payments',
    field: 'Technology',
    ad: `DevOps Engineer
Example Payments, Remote (India)

Responsibilities
- Build and maintain CI/CD pipelines with GitHub Actions
- Manage Kubernetes clusters on AWS (EKS) using Terraform
- Improve monitoring and alerting with Prometheus and Grafana
- Respond to incidents as part of an on-call rotation

Required: 3+ years of experience in DevOps or SRE; strong Linux and Bash; Docker and Kubernetes in production; Terraform.
Preferred: Python or Go scripting; experience with PCI DSS environments.`,
    expect: [
      m('CI/CD'),
      m('GitHub Actions'),
      r('Kubernetes'),
      m('AWS'),
      r('Terraform'),
      m('Prometheus'),
      m('Grafana'),
      m('Incident Management'),
      r('Linux'),
      r('Bash'),
      r('Docker'),
      p('Python'),
      p('Go'),
      p('PCI DSS'),
    ],
    experience: ['3+ years of experience'],
    ok: ['Git', 'DevOps'],
  },
];
