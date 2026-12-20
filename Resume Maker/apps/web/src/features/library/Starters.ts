import { cloneWithNewIds, createResume, newId, type ResumeDocument } from '@applymate/resume-schema';

export const starters = [
  { id: 'blank', label: 'Start from scratch' },
  { id: 'fresher', label: 'Fresher · Software engineer' },
  { id: 'senior', label: 'Experienced · Data engineering' },
  { id: 'operations', label: 'Operations coordinator' },
  { id: 'switch', label: 'Career change · Finance to analytics' },
];

export async function sampleResume(id: string, title: string): Promise<ResumeDocument> {
  if (id === 'senior' || id === 'fresher') {
    const { shortFresher, longSenior } = await import('@applymate/resume-schema/fixtures');
    return cloneWithNewIds(id === 'senior' ? longSenior : shortFresher, title);
  }
  const analytics = id === 'switch';
  const doc = createResume({ title });
  const headline = analytics ? 'Data Analyst' : 'Operations Coordinator';
  return {
    ...doc,
    basics: {
      fullName: 'Neha Rao',
      headline,
      email: 'neha@example.com',
      location: { city: 'Hyderabad', country: 'India' },
      links: [],
    },
    sections: [
      {
        kind: 'summary',
        visible: true,
        id: newId(),
        origin: 'user',
        content: [
          {
            type: 'text',
            text: analytics
              ? 'Accounts executive moving into analytics after building SQL reports for monthly reconciliation.'
              : 'Operations coordinator supporting dispatch, supplier follow-up and stock reconciliation across two warehouses.',
          },
        ],
      },
      {
        kind: 'technicalSkills',
        visible: true,
        id: newId(),
        groups: [
          {
            id: newId(),
            skills: analytics ? ['SQL', 'Excel', 'Power BI'] : ['Inventory control', 'Excel', 'Vendor coordination'],
          },
        ],
      },
      {
        kind: 'experience',
        visible: true,
        id: newId(),
        items: [
          {
            id: newId(),
            role: analytics ? 'Accounts Executive' : headline,
            organization: 'Sample Trading Co.',
            dates: { start: { year: 2023 }, end: 'present' },
            bullets: [
              bullet(
                analytics
                  ? 'Matched 800 monthly invoices to payment records and flagged duplicate entries using Excel.'
                  : 'Coordinated 45 daily dispatches and introduced a handover checklist that reduced missed pickups by 18%.',
              ),
            ],
          },
        ],
      },
      {
        kind: 'projects',
        visible: true,
        id: newId(),
        items: [
          {
            id: newId(),
            name: analytics ? 'Receivables dashboard' : 'Weekly inventory review',
            bullets: [
              bullet(
                analytics
                  ? 'Grouped outstanding invoices by age in SQL and built a Power BI report for the collections team.'
                  : 'Created a reorder tracker that highlighted stock shortages before the weekly purchasing meeting.',
              ),
            ],
          },
        ],
      },
      {
        kind: 'education',
        visible: true,
        id: newId(),
        items: [
          {
            id: newId(),
            qualification: 'B.Com',
            institution: 'Sample College of Commerce',
            dates: { start: { year: 2020 }, end: { year: 2023 } },
            bullets: [],
          },
        ],
      },
    ],
  };
}

const bullet = (text: string) => ({
  id: newId(),
  origin: 'user' as const,
  content: [{ type: 'text' as const, text }],
});
