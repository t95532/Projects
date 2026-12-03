/**
 * Resume data model types — inferred from the Zod schemas in schema.ts (single source of truth).
 * See docs/RESUME_DATA_MODEL.md.
 */
import type { z } from 'zod';
import type {
  AchievementItemSchema,
  BasicsSchema,
  BulletSchema,
  CertificationItemSchema,
  CustomItemSchema,
  DateRangeSchema,
  EducationItemSchema,
  ExperienceItemSchema,
  InlineSchema,
  LanguageItemSchema,
  PartialDateSchema,
  ProfileSchema,
  ProjectItemSchema,
  ProvenanceSchema,
  PublicationItemSchema,
  ResumeDocumentSchema,
  ResumeSettingsSchema,
  RichTextSchema,
  SectionSchema,
  SkillGroupSchema,
  VolunteerItemSchema,
} from './schema.ts';

export type UUID = string;
export type ISODateTime = string;

export type Inline = z.infer<typeof InlineSchema>;
export type RichText = z.infer<typeof RichTextSchema>;
export type Provenance = z.infer<typeof ProvenanceSchema>;
export type Bullet = z.infer<typeof BulletSchema>;
export type PartialDate = z.infer<typeof PartialDateSchema>;
export type DateRange = z.infer<typeof DateRangeSchema>;
export type Basics = z.infer<typeof BasicsSchema>;

export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;
export type CertificationItem = z.infer<typeof CertificationItemSchema>;
export type AchievementItem = z.infer<typeof AchievementItemSchema>;
export type LanguageItem = z.infer<typeof LanguageItemSchema>;
export type PublicationItem = z.infer<typeof PublicationItemSchema>;
export type VolunteerItem = z.infer<typeof VolunteerItemSchema>;
export type SkillGroup = z.infer<typeof SkillGroupSchema>;
export type CustomItem = z.infer<typeof CustomItemSchema>;

export type Section = z.infer<typeof SectionSchema>;
export type SectionKind = Section['kind'];
export type SectionOf<K extends SectionKind> = Extract<Section, { kind: K }>;

export type ResumeSettings = z.infer<typeof ResumeSettingsSchema>;
export type PageSize = ResumeSettings['pageSize'];
export type MarginPreset = ResumeSettings['margins'];
export type DateFormat = ResumeSettings['dateFormat'];

export type ResumeDocument = z.infer<typeof ResumeDocumentSchema>;
export type Profile = z.infer<typeof ProfileSchema>;

export const SECTION_KINDS = [
  'summary',
  'experience',
  'education',
  'technicalSkills',
  'softSkills',
  'projects',
  'certifications',
  'achievements',
  'languages',
  'publications',
  'volunteer',
  'custom',
] as const satisfies readonly SectionKind[];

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
