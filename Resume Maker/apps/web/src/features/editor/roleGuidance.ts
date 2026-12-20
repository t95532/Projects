import type { ResumeDocument, SectionOf } from '@applymate/resume-schema';

export const stages = ['General', 'Fresher', 'Experienced', 'Career change'] as const;
export type Stage = (typeof stages)[number];

export const stageTips: Record<Stage, string> = {
  General:
    'Choose a career stage for more specific writing tips. This choice lasts until you close or reload the editor.',
  Fresher:
    'Lead with education and a project or internship. Explain your own contribution and what you tested or learned.',
  Experienced: 'Lead with recent work. Show the scope of a decision you owned and the change it produced.',
  'Career change':
    'Connect a transferable skill from your previous work to the new role. Back it up with a recent project or training.',
};

function guide(pattern: RegExp, role: string, skills: string, action: string, method: string, outcome: string) {
  return { pattern, role, skills: skills.split('|'), action, method, outcome };
}
export type Guide = ReturnType<typeof guide>;

// Ordered from specialist titles to broad families. Examples are prompts, never auto-filled claims.
export const guides = [
  guide(
    /\b(data scien(?:tists?|ce)|predictive model(?:l?er|ling))\b/,
    'Data science',
    'Python|SQL|Machine Learning|Pandas|Power BI|Statistics|Scikit-learn|XGBoost|Model evaluation',
    'Built a churn prediction model',
    'Python and customer usage data',
    'The retention team prioritised high-risk accounts',
  ),
  guide(
    /\b(machine learning|ml|ai|genai|artificial intelligence|nlp|llm) (engineer|developer|specialist|scientist)|\bmlops\b/,
    'AI and machine learning',
    'Python|PyTorch|TensorFlow|NLP|Model evaluation|MLOps|Docker|FastAPI',
    'Evaluated a support assistant',
    'a test set of customer questions',
    'The team identified gaps in answer quality',
  ),
  guide(
    /\b(data engineer|etl|analytics engineer|big data)/,
    'Data engineering',
    'SQL|Python|Apache Spark|Airflow|ETL|Data modelling|Databricks|Azure',
    'Automated a nightly data pipeline',
    'Spark and SQL',
    'Analysts received reports before the morning review',
  ),
  guide(
    /\b(business analyst|business analysis|systems analyst)/,
    'Business analysis',
    'Requirements gathering|SQL|Excel|Process mapping|User stories|UAT|Jira',
    'Mapped an order approval process',
    'interviews and process diagrams',
    'The team removed a duplicate approval step',
  ),
  guide(
    /\b(data analy|bi analyst|power bi|business intelligence|mis executive|reporting analyst|tableau)/,
    'Data analytics',
    'SQL|Excel|Power BI|Python|Tableau|DAX|Data visualisation|Statistics',
    'Built a sales dashboard',
    'SQL and Power BI',
    'Managers spotted declining orders by region',
  ),
  guide(
    /\b(qa\b|sdet|software test|test engineer|automation test|quality assurance)/,
    'Software testing',
    'Test planning|Selenium|Playwright|API testing|Postman|SQL|Regression testing|Jira',
    'Automated checkout tests',
    'Playwright',
    'The tests caught a payment defect before release',
  ),
  guide(
    /\b(devops|cloud engineer|site reliability|sre|platform engineer|cloud architect)/,
    'Cloud and DevOps',
    'Linux|Docker|Kubernetes|AWS|Azure|Terraform|CI/CD|Monitoring',
    'Automated deployments',
    'Terraform and CI pipelines',
    'Releases required fewer manual steps',
  ),
  guide(
    /\b(it support|help ?desk|service desk|system[s]? administrator|network engineer|desktop support)/,
    'IT support',
    'Windows|Linux|Active Directory|TCP/IP|Microsoft 365|Troubleshooting|Ticket management',
    'Resolved recurring sign-in issues',
    'account and device logs',
    'Staff regained reliable access',
  ),
  guide(
    /\b(ui\b|ux\b|product designer|interaction designer)/,
    'Product design',
    'Figma|Prototyping|User research|Wireframing|Usability testing|Design systems|Accessibility',
    'Redesigned a checkout form',
    'feedback from usability tests',
    'Customers completed checkout with fewer errors',
  ),
  guide(
    /\b(react native|android|ios|mobile (app|developer|engineer)|flutter)/,
    'Mobile development',
    'Kotlin|Swift|Flutter|React Native|REST APIs|Git|Mobile testing',
    'Built an offline reading feature',
    'local caching',
    'Users could read saved articles without a connection',
  ),
  guide(
    /\b(front ?end|react|angular|web designer)/,
    'Frontend development',
    'HTML|CSS|JavaScript|TypeScript|React|Accessibility|Git|Unit testing',
    'Built a responsive search page',
    'React and TypeScript',
    'Users could filter results on mobile',
  ),
  guide(
    /\b(full ?stack|mern|mean stack)/,
    'Full-stack development',
    'JavaScript|React|Node.js|REST APIs|SQL|Git|Docker|TypeScript',
    'Built a booking portal',
    'React and a REST API',
    'Customers could reschedule appointments online',
  ),
  guide(
    /\b(java\b|spring boot)/,
    'Java development',
    'Java|Spring Boot|SQL|Hibernate|REST APIs|JUnit|Git|Docker',
    'Developed an order service',
    'Spring Boot and SQL',
    'The service prevented duplicate orders',
  ),
  guide(
    /\b(python developer|django|fastapi)/,
    'Python development',
    'Python|Django|FastAPI|SQL|REST APIs|Pytest|Git|Docker',
    'Built a reporting API',
    'Python and FastAPI',
    'Analysts could request reports on demand',
  ),
  guide(
    /\b(back ?end|software|developer|programmer|web development|sde)\b/,
    'Software development',
    'Git|SQL|REST APIs|Python|Java|Unit testing|Data structures|Docker',
    'Improved a product search service',
    'database indexing',
    'Search results loaded faster',
  ),
  guide(
    /\b(product manager|product owner|product management)/,
    'Product management',
    'Roadmapping|Product analytics|User research|Prioritisation|A/B testing|Agile|SQL',
    'Prioritised onboarding fixes',
    'funnel analysis and interviews',
    'More customers completed setup',
  ),
  guide(
    /\b(project manager|project coordinator|scrum master|program manager|project management)/,
    'Project management',
    'Project planning|Budgeting|Agile|Scrum|Risk management|Jira|Stakeholder management',
    'Coordinated a product launch',
    'a shared dependency tracker',
    'Teams resolved blockers before release',
  ),
  guide(
    /\b(marketing|seo|content writer|social media)/,
    'Marketing',
    'SEO|Google Analytics|Content strategy|Campaign management|Email marketing|Google Ads',
    'Improved a landing page',
    'search query analysis',
    'More visitors reached the enquiry form',
  ),
  guide(
    /\b(sales|business development|account manager)/,
    'Sales',
    'CRM|Lead generation|Sales forecasting|Negotiation|Prospecting|Account management',
    'Prioritised sales leads',
    'CRM activity reports',
    'The team followed up on promising enquiries sooner',
  ),
  guide(
    /\b(hr|human resources|recruit|talent acquisition)/,
    'Human resources',
    'Recruitment|Onboarding|HRIS|Payroll|Excel|Employee engagement',
    'Organised new hire onboarding',
    'a shared checklist',
    'New employees received access on their first day',
  ),
  guide(
    /\b(financ|accountant|accounts|accounting|audit|bookkeep)/,
    'Finance and accounting',
    'Excel|Financial reporting|Reconciliation|Tally|GST|Budgeting|Accounts payable',
    'Reconciled supplier invoices',
    'Excel and payment records',
    'The review caught duplicate payments',
  ),
  guide(
    /\b(customer (service|support|success)|call cent|bpo)/,
    'Customer support',
    'CRM|Ticket management|Troubleshooting|Customer service|Escalation management|Zendesk',
    'Documented common billing questions',
    'support ticket analysis',
    'Agents could resolve enquiries on the first call',
  ),
  guide(
    /\b(operations|supply chain|logistics|warehouse|transportation|inventory)/,
    'Operations',
    'Excel|Inventory control|Process improvement|Vendor management|Logistics|Reporting',
    'Improved dispatch scheduling',
    'a daily inventory tracker',
    'The warehouse reduced missed pickups',
  ),
  guide(
    /\b(embedded|electronics|vlsi|fpga)/,
    'Electronics and embedded systems',
    'C|Embedded C|Verilog|FPGA|Vivado|Microcontrollers|UART|PCB design',
    'Implemented a sensor interface',
    'a microcontroller and UART',
    'The prototype recorded readings reliably',
  ),
];
export const general = guide(
  /./,
  'General',
  'Excel|Reporting|Documentation|Research|Project planning|Process improvement',
  'Organised a shared task tracker',
  'a weekly team review',
  'Colleagues could spot overdue tasks earlier',
);
export function guideFor(role: string | undefined) {
  const title =
    role
      ?.trim()
      .toLowerCase()
      .replace(/[-_/]+/g, ' ')
      .replace(/\s+/g, ' ') ?? '';
  return guides.find((g) => g.pattern.test(title)) ?? general;
}

const key = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
export function savedSkills(doc: ResumeDocument) {
  const skills = new Set<string>();
  for (const s of doc.sections)
    if (s.kind === 'technicalSkills' || s.kind === 'softSkills')
      for (const group of s.groups) for (const skill of group.skills) skills.add(key(skill));
  return skills;
}
export const includesSkill = (skills: ReadonlySet<string>, value: string) => skills.has(key(value));

type SkillsKind = 'technicalSkills' | 'softSkills';
export function skillDestination(doc: ResumeDocument, groupId: string, kind: SkillsKind = 'technicalSkills') {
  const section = doc.sections.find((s): s is SectionOf<SkillsKind> => s.kind === kind);
  const group = section?.groups.find((g) => g.id === groupId);
  const error =
    section && !section.visible
      ? 'Show the ' +
        (kind === 'technicalSkills' ? 'technical' : 'soft') +
        ' skills section in Content before adding skills.'
      : !section && doc.sections.length >= 30
        ? 'Remove a section to make room for skills.'
        : group && group.skills.length >= 100
          ? 'This group is full. Choose another group.'
          : !group && section && section.groups.length >= 30
            ? 'Choose an existing skill group.'
            : '';
  return { section, group, error };
}

export function addSuggestedSkill(
  doc: ResumeDocument,
  skill: string,
  groupId: string,
  ids: { group: string; section: string },
  kind: SkillsKind = 'technicalSkills',
): ResumeDocument {
  const { section, group, error } = skillDestination(doc, groupId, kind);
  if (error || !skill.trim() || skill.length > 80 || includesSkill(savedSkills(doc), skill)) return doc;
  const groups = section?.groups ?? [];
  const next: SectionOf<SkillsKind> = {
    ...section,
    kind,
    id: section?.id ?? ids.section,
    visible: true,
    groups: group
      ? groups.map((g) => (g === group ? { ...g, skills: [...g.skills, skill] } : g))
      : [...groups, { id: ids.group, skills: [skill] }],
  };
  return { ...doc, sections: section ? doc.sections.map((s) => (s === section ? next : s)) : [...doc.sections, next] };
}

export function writingHint(text: string, stage: Stage) {
  if (
    /(?:^|\n)\s*(?:i\s+)?(?:worked on|responsible for|helped (?:with|in)|involved in|assisted with|participated in)\b/i.test(
      text,
    )
  )
    return 'Start with what you personally did. Replace the opening with a precise verb such as built, analysed or coordinated.';
  if (
    text.trim() &&
    !/\d|\b(?:improved|saved|reduced|increased|enabled|prevented|resulted|allowed|helped|so that)\b/i.test(text)
  )
    return 'What changed because of your work? Describe an outcome or add a number you can verify.';
  if (stage === 'Fresher') return 'Use a course project, internship or volunteer task. Describe your own contribution.';
  if (stage === 'Career change') return 'Show how a skill from your previous work applies to this role.';
  if (stage === 'Experienced') return 'Show the scope you owned and the outcome for your team or customers.';
  return 'Describe what you did, how you did it and what changed.';
}

// Restrict changes to the group the user is looking at, even when the same skill also appears elsewhere.
export function removeSuggestedSkill(doc: ResumeDocument, skill: string, groupId: string): ResumeDocument {
  const { section, group } = skillDestination(doc, groupId);
  if (!section?.visible || !group || !skill.trim()) return doc;
  const index = group.skills.findIndex((s) => key(s) === key(skill));
  if (index < 0) return doc;
  const skills = group.skills.filter((_, i) => i !== index);
  const groups = section.groups.map((g) => (g === group ? { ...g, skills } : g));
  return { ...doc, sections: doc.sections.map((s) => (s === section ? { ...s, groups } : s)) };
}

const catalogue = [...new Set(guides.flatMap((g) => g.skills))].toSorted();
export function skillOptions(family: Guide, query: string, chosen: string[], technologies: string[]) {
  const term = key(query);
  const suggestions = family === general ? [] : family.skills;
  const options = [...suggestions, ...technologies, ...chosen, ...(term ? catalogue : [])];
  const seen = new Set<string>();
  return options.filter((skill) => {
    const name = key(skill);
    if (!name || skill.length > 80 || !name.includes(term) || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}
