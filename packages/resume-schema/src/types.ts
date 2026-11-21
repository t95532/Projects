/**
 * Resume data model — see docs/RESUME_DATA_MODEL.md.
 * Phase 1.6 ships the TypeScript types only; Zod schemas and migrations arrive in Phase 3
 * and become the single source of truth (these types will then be inferred from them).
 */

export type UUID = string;
export type ISODateTime = string;

// ── Rich text ───────────────────────────────────────────────────
export type Inline =
  | { type: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { type: 'link'; text: string; href: string };
export type RichText = Inline[];

export type Provenance = 'user' | 'imported' | 'ai-accepted';
export type Bullet = { id: UUID; content: RichText; origin: Provenance };

// ── Dates ───────────────────────────────────────────────────────
export type PartialDate = { year: number; month?: number };
export type DateRange = { start?: PartialDate; end?: PartialDate | 'present' };

// ── Basics ──────────────────────────────────────────────────────
export type Basics = {
  fullName: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: { city?: string; region?: string; country?: string };
  links: { id: UUID; label: string; url: string }[];
  photoAssetId?: UUID;
  dateOfBirth?: string;
  nationality?: string;
  declaration?: string;
};

// ── Items ───────────────────────────────────────────────────────
export type ExperienceItem = {
  id: UUID;
  role: string;
  organization: string;
  location?: string;
  employmentType?: 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance';
  dates: DateRange;
  bullets: Bullet[];
  technologies?: string[];
};
export type EducationItem = {
  id: UUID;
  institution: string;
  qualification: string;
  field?: string;
  location?: string;
  dates: DateRange;
  grade?: string;
  bullets: Bullet[];
};
export type ProjectItem = {
  id: UUID;
  name: string;
  role?: string;
  url?: string;
  dates?: DateRange;
  bullets: Bullet[];
  technologies?: string[];
};
export type CertificationItem = {
  id: UUID;
  name: string;
  issuer?: string;
  date?: PartialDate;
  expires?: PartialDate;
  credentialId?: string;
  url?: string;
};
export type AchievementItem = { id: UUID; title: string; date?: PartialDate; description?: RichText };
export type LanguageItem = {
  id: UUID;
  language: string;
  proficiency?: 'native' | 'fluent' | 'professional' | 'intermediate' | 'basic';
};
export type PublicationItem = {
  id: UUID;
  title: string;
  publisher?: string;
  date?: PartialDate;
  url?: string;
  authors?: string;
  description?: RichText;
};
export type VolunteerItem = { id: UUID; role: string; organization: string; dates: DateRange; bullets: Bullet[] };
export type SkillGroup = { id: UUID; name?: string; skills: string[] };
export type CustomItem = { id: UUID; title?: string; subtitle?: string; dates?: DateRange; bullets: Bullet[] };

// ── Sections ────────────────────────────────────────────────────
type SectionBase = { id: UUID; visible: boolean; title?: string };

export type SummarySection = SectionBase & { kind: 'summary'; content: RichText; origin: Provenance };
export type ExperienceSection = SectionBase & { kind: 'experience'; items: ExperienceItem[] };
export type EducationSection = SectionBase & { kind: 'education'; items: EducationItem[] };
export type TechnicalSkillsSection = SectionBase & { kind: 'technicalSkills'; groups: SkillGroup[] };
export type SoftSkillsSection = SectionBase & { kind: 'softSkills'; groups: SkillGroup[] };
export type ProjectsSection = SectionBase & { kind: 'projects'; items: ProjectItem[] };
export type CertificationsSection = SectionBase & { kind: 'certifications'; items: CertificationItem[] };
export type AchievementsSection = SectionBase & { kind: 'achievements'; items: AchievementItem[] };
export type LanguagesSection = SectionBase & { kind: 'languages'; items: LanguageItem[] };
export type PublicationsSection = SectionBase & { kind: 'publications'; items: PublicationItem[] };
export type VolunteerSection = SectionBase & { kind: 'volunteer'; items: VolunteerItem[] };
export type CustomSection = SectionBase & { kind: 'custom'; title: string; items: CustomItem[] };

export type Section =
  | SummarySection
  | ExperienceSection
  | EducationSection
  | TechnicalSkillsSection
  | SoftSkillsSection
  | ProjectsSection
  | CertificationsSection
  | AchievementsSection
  | LanguagesSection
  | PublicationsSection
  | VolunteerSection
  | CustomSection;

export type SectionKind = Section['kind'];

// ── Settings & document ─────────────────────────────────────────
export type PageSize = 'A4' | 'Letter';
export type MarginPreset = 'narrow' | 'normal' | 'wide';
export type DateFormat = 'MMM YYYY' | 'MM/YYYY' | 'YYYY';

export type ResumeSettings = {
  pageSize: PageSize;
  fontScale: number;
  accentColor?: string;
  margins: MarginPreset;
  dateFormat: DateFormat;
  atsProfileId?: string;
};

export type ResumeDocument = {
  schemaVersion: 1;
  id: UUID;
  title: string;
  targetRole?: string;
  basics: Basics;
  sections: Section[];
  templateId: string;
  settings: ResumeSettings;
  revision: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  sourceProfileId?: UUID;
};

export const DEFAULT_SECTION_TITLES: Record<SectionKind, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  technicalSkills: 'Technical Skills',
  softSkills: 'Soft Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
  publications: 'Publications',
  volunteer: 'Volunteer Experience',
  custom: 'Additional Information',
};

export const DEFAULT_SETTINGS: ResumeSettings = {
  pageSize: 'A4',
  fontScale: 1,
  margins: 'normal',
  dateFormat: 'MMM YYYY',
};
