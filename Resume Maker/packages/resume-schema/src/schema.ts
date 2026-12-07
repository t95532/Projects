/**
 * Zod schemas — the single source of truth for the resume data model (RESUME_DATA_MODEL.md).
 *
 * These schemas enforce STRUCTURAL validity for storage: shape, enums, numeric ranges, length limits and
 * absence of control characters. They deliberately do NOT enforce content quality (email format, URL
 * protocol, date order, required name) — a half-typed draft must still autosave. Quality rules live in
 * `checks.ts` and are reported to the user as errors/warnings; renderers additionally refuse unsafe links.
 */
import { z } from 'zod';

/**
 * `jitless`, applied wherever the schemas are loaded (the page, every worker, Node tests). Zod otherwise tries
 * `new Function('')` once to see whether it may compile faster validators. The production security policy forbids
 * that (SECURITY.md §3: no 'unsafe-eval'), and browsers report the attempt as a policy violation even though Zod
 * catches the error (CSP probes 2026-12-03 and 2026-12-07). Validation is the same, without generated code.
 */
z.config({ jitless: true });

// ── Primitives ──────────────────────────────────────────────────────
/** Control characters other than tab and newline are never valid in stored text. */
// oxlint-disable-next-line eslint/no-control-regex -- intentional: this pattern exists to reject control characters
const NO_CONTROL_CHARS = /^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/;

export const text = (max: number) =>
  z.string().max(max).regex(NO_CONTROL_CHARS, { message: 'Contains control characters' });

/** Record identifiers: UUIDs for user data; short slugs are accepted for fixtures and templates. */
export const IdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, { message: 'Invalid identifier' });
export const IsoDateTimeSchema = z.iso.datetime();

export const PartialDateSchema = z.strictObject({
  year: z.int().min(1900).max(2100),
  month: z.int().min(1).max(12).optional(),
});
export const DateRangeSchema = z.strictObject({
  start: PartialDateSchema.optional(),
  end: z.union([PartialDateSchema, z.literal('present')]).optional(),
});

export const ProvenanceSchema = z.enum(['user', 'imported', 'ai-accepted']);

// ── Rich text ───────────────────────────────────────────────────────
export const InlineSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('text'),
    text: text(2000),
    bold: z.boolean().optional(),
    italic: z.boolean().optional(),
  }),
  z.strictObject({ type: z.literal('link'), text: text(500), href: text(2048) }),
]);
export const RichTextSchema = z.array(InlineSchema).max(50);

export const BulletSchema = z.strictObject({ id: IdSchema, content: RichTextSchema, origin: ProvenanceSchema });
const bullets = z.array(BulletSchema).max(30);
const tags = z.array(text(80)).max(50);

// ── Basics ──────────────────────────────────────────────────────────
export const LinkSchema = z.strictObject({ id: IdSchema, label: text(60), url: text(2048) });

export const BasicsSchema = z.strictObject({
  fullName: text(100),
  headline: text(200).optional(),
  email: text(254).optional(),
  phone: text(40).optional(),
  location: z
    .strictObject({ city: text(100).optional(), region: text(100).optional(), country: text(100).optional() })
    .optional(),
  links: z.array(LinkSchema).max(10),
  photoAssetId: IdSchema.optional(),
  dateOfBirth: text(40).optional(),
  nationality: text(60).optional(),
  declaration: text(1000).optional(),
});

// ── Section items ───────────────────────────────────────────────────
export const ExperienceItemSchema = z.strictObject({
  id: IdSchema,
  role: text(200),
  organization: text(200),
  location: text(200).optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'internship', 'freelance']).optional(),
  dates: DateRangeSchema,
  bullets,
  technologies: tags.optional(),
});
export const EducationItemSchema = z.strictObject({
  id: IdSchema,
  institution: text(200),
  qualification: text(200),
  field: text(200).optional(),
  location: text(200).optional(),
  dates: DateRangeSchema,
  grade: text(60).optional(),
  bullets,
});
export const ProjectItemSchema = z.strictObject({
  id: IdSchema,
  name: text(200),
  role: text(200).optional(),
  url: text(2048).optional(),
  dates: DateRangeSchema.optional(),
  bullets,
  technologies: tags.optional(),
});
export const CertificationItemSchema = z.strictObject({
  id: IdSchema,
  name: text(200),
  issuer: text(200).optional(),
  date: PartialDateSchema.optional(),
  expires: PartialDateSchema.optional(),
  credentialId: text(100).optional(),
  url: text(2048).optional(),
});
export const AchievementItemSchema = z.strictObject({
  id: IdSchema,
  title: text(200),
  date: PartialDateSchema.optional(),
  description: RichTextSchema.optional(),
});
export const LanguageItemSchema = z.strictObject({
  id: IdSchema,
  language: text(60),
  proficiency: z.enum(['native', 'fluent', 'professional', 'intermediate', 'basic']).optional(),
});
export const PublicationItemSchema = z.strictObject({
  id: IdSchema,
  title: text(300),
  publisher: text(200).optional(),
  date: PartialDateSchema.optional(),
  url: text(2048).optional(),
  authors: text(500).optional(),
  description: RichTextSchema.optional(),
});
export const VolunteerItemSchema = z.strictObject({
  id: IdSchema,
  role: text(200),
  organization: text(200),
  dates: DateRangeSchema,
  bullets,
});
export const SkillGroupSchema = z.strictObject({
  id: IdSchema,
  name: text(80).optional(),
  skills: z.array(text(80)).max(100),
});
export const CustomItemSchema = z.strictObject({
  id: IdSchema,
  title: text(200).optional(),
  subtitle: text(200).optional(),
  dates: DateRangeSchema.optional(),
  bullets,
});

// ── Sections ────────────────────────────────────────────────────────
const base = { id: IdSchema, visible: z.boolean(), title: text(80).optional() };
const items = <T extends z.ZodType>(item: T) => z.array(item).max(50);

export const SectionSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...base, kind: z.literal('summary'), content: RichTextSchema, origin: ProvenanceSchema }),
  z.strictObject({ ...base, kind: z.literal('experience'), items: items(ExperienceItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('education'), items: items(EducationItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('technicalSkills'), groups: z.array(SkillGroupSchema).max(30) }),
  z.strictObject({ ...base, kind: z.literal('softSkills'), groups: z.array(SkillGroupSchema).max(30) }),
  z.strictObject({ ...base, kind: z.literal('projects'), items: items(ProjectItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('certifications'), items: items(CertificationItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('achievements'), items: items(AchievementItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('languages'), items: items(LanguageItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('publications'), items: items(PublicationItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('volunteer'), items: items(VolunteerItemSchema) }),
  z.strictObject({ ...base, kind: z.literal('custom'), title: text(80), items: items(CustomItemSchema) }),
]);

// ── Settings & documents ────────────────────────────────────────────
export const ResumeSettingsSchema = z.strictObject({
  pageSize: z.enum(['A4', 'Letter']),
  fontScale: z.number().min(0.9).max(1.1),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  margins: z.enum(['narrow', 'normal', 'wide']),
  dateFormat: z.enum(['MMM YYYY', 'MM/YYYY', 'YYYY']),
  atsProfileId: IdSchema.optional(),
});

export const RESUME_SCHEMA_VERSION = 1 as const;

export const ResumeDocumentSchema = z.strictObject({
  schemaVersion: z.literal(RESUME_SCHEMA_VERSION),
  id: IdSchema,
  title: text(120),
  targetRole: text(120).optional(),
  basics: BasicsSchema,
  sections: z.array(SectionSchema).max(30),
  templateId: IdSchema,
  settings: ResumeSettingsSchema,
  revision: z.int().min(1),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
  sourceProfileId: IdSchema.optional(),
});

export const ProfileSchema = z.strictObject({
  schemaVersion: z.literal(RESUME_SCHEMA_VERSION),
  id: IdSchema,
  basics: BasicsSchema,
  sections: z.array(SectionSchema).max(30),
  revision: z.int().min(1),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
