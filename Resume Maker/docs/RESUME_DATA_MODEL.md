# ProgressMiles — Resume Data Model

| | |
|---|---|
| Status | Approved design (Phase 1.5) — to be implemented in `packages/resume-schema` (Phase 3) |
| Last updated | 2026-11-21 |
| Source of truth once implemented | Zod schemas in `packages/resume-schema/src`; this document must be updated with every schema change |

## 1. Design principles

1. **One structured model** feeds the editor, PDF, DOCX, ATS engine, JD analyzer and AI tasks.
2. **Presentation-free content.** The data holds facts and text, never layout. Templates decide how things look.
3. **Restricted rich text.** Bold, italic and links only. Every renderer and the ATS engine can represent these faithfully.
4. **Sync-ready.** UUIDs, revisions, timestamps and schema versions exist from v1, so cloud sync can be added later (TD-008).
5. **Provenance.** Text records where it came from (user, import, accepted AI suggestion) to support the anti-fabrication guardrails.
6. **Validated at every boundary.** Editor input, IndexedDB reads, backup imports, file imports and AI outputs all pass the same Zod schemas.

## 2. Entities

```
Profile (1, reusable master data)            ResumeDocument (many)
  basics                                      id, title, targetRole
  sections (master library of entries)  ──►   basics (copied)
                                              sections (copied + edited, ordered)
                                              templateId, settings
                                              revision, timestamps
AppSettings (1)     Asset (photos, referenced by id)
```

**Profile → resume:** creating a resume **copies** entries from the profile. Edits to a resume never change the profile or other resumes. The user can explicitly pull updated entries from the profile (P1). See TD-014.

## 3. Type definitions (design-level TypeScript)

```ts
type UUID = string;                 // crypto.randomUUID()
type ISODateTime = string;          // 2026-11-21T10:15:00.000Z

// ── Rich text ───────────────────────────────────────────────────
type Inline =
  | { type: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { type: 'link'; text: string; href: string };          // http(s): or mailto: only
type RichText = Inline[];

type Provenance = 'user' | 'imported' | 'ai-accepted';

type Bullet = { id: UUID; content: RichText; origin: Provenance };

// ── Dates ───────────────────────────────────────────────────────
type PartialDate = { year: number; month?: number /* 1–12 */ };
type DateRange = { start?: PartialDate; end?: PartialDate | 'present' };

// ── Basics ──────────────────────────────────────────────────────
type Basics = {
  fullName: string;
  headline?: string;                       // "Senior Data Analyst"
  email?: string;
  phone?: string;
  location?: { city?: string; region?: string; country?: string };
  links: { id: UUID; label: string; url: string }[];   // LinkedIn, GitHub, portfolio
  // Optional regional fields — UI warns about ATS / bias / privacy implications
  photoAssetId?: UUID;
  dateOfBirth?: string;                    // free text as the user wants it shown
  nationality?: string;
  declaration?: string;                    // Indian standard format
};

// ── Section items ───────────────────────────────────────────────
type ExperienceItem = {
  id: UUID; role: string; organization: string; location?: string;
  employmentType?: 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance';
  dates: DateRange; bullets: Bullet[]; technologies?: string[];
};
type EducationItem = {
  id: UUID; institution: string; qualification: string; field?: string;
  location?: string; dates: DateRange; grade?: string; bullets: Bullet[];
};
type ProjectItem = {
  id: UUID; name: string; role?: string; url?: string; dates?: DateRange;
  bullets: Bullet[]; technologies?: string[];
};
type CertificationItem = {
  id: UUID; name: string; issuer?: string; date?: PartialDate; expires?: PartialDate;
  credentialId?: string; url?: string;
};
type AchievementItem   = { id: UUID; title: string; date?: PartialDate; description?: RichText };
type LanguageItem      = { id: UUID; language: string;
                           proficiency?: 'native' | 'fluent' | 'professional' | 'intermediate' | 'basic' };
type PublicationItem   = { id: UUID; title: string; publisher?: string; date?: PartialDate;
                           url?: string; authors?: string; description?: RichText };
type VolunteerItem     = { id: UUID; role: string; organization: string; dates: DateRange; bullets: Bullet[] };
type SkillGroup        = { id: UUID; name?: string; skills: string[] };   // "Languages: Python, SQL"
type CustomItem        = { id: UUID; title?: string; subtitle?: string; dates?: DateRange; bullets: Bullet[] };

// ── Sections ────────────────────────────────────────────────────
type SectionBase = { id: UUID; visible: boolean; title?: string /* overrides default heading */ };

type Section =
  | SectionBase & { kind: 'summary';        content: RichText; origin: Provenance }
  | SectionBase & { kind: 'experience';     items: ExperienceItem[] }
  | SectionBase & { kind: 'education';      items: EducationItem[] }
  | SectionBase & { kind: 'technicalSkills'; groups: SkillGroup[] }
  | SectionBase & { kind: 'softSkills';     groups: SkillGroup[] }
  | SectionBase & { kind: 'projects';       items: ProjectItem[] }
  | SectionBase & { kind: 'certifications'; items: CertificationItem[] }
  | SectionBase & { kind: 'achievements';   items: AchievementItem[] }
  | SectionBase & { kind: 'languages';      items: LanguageItem[] }
  | SectionBase & { kind: 'publications';   items: PublicationItem[] }
  | SectionBase & { kind: 'volunteer';      items: VolunteerItem[] }
  | SectionBase & { kind: 'custom';         title: string; items: CustomItem[] };

// ── Settings ────────────────────────────────────────────────────
type ResumeSettings = {
  pageSize: 'A4' | 'Letter';               // default 'A4'
  fontFamily?: FontId;                      // from the curated, metric-compatible list (TD-007)
  fontScale: number;                        // 0.9 – 1.1, default 1.0
  accentColor?: string;                     // validated #RRGGBB; contrast-checked
  margins: 'narrow' | 'normal' | 'wide';    // default 'normal'
  dateFormat: 'MMM YYYY' | 'MM/YYYY' | 'YYYY';
  atsProfileId?: AtsPlatformId;
};

// ── Documents ───────────────────────────────────────────────────
type ResumeDocument = {
  schemaVersion: 1;
  id: UUID;
  title: string;                            // user-facing name: "Data Analyst – Flipkart"
  targetRole?: string;
  basics: Basics;
  sections: Section[];                      // array order = render order
  templateId: TemplateId;
  settings: ResumeSettings;
  revision: number;                         // +1 per saved change; optimistic concurrency
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  sourceProfileId?: UUID;
};

type Profile = {
  schemaVersion: 1; id: UUID; basics: Basics; sections: Section[];
  revision: number; createdAt: ISODateTime; updatedAt: ISODateTime;
};

type Asset = { id: UUID; mimeType: 'image/jpeg' | 'image/png'; bytes: Blob; width: number; height: number };
```

## 4. Validation rules (summary)

| Field | Rule |
|---|---|
| `fullName` | Required for export; 1–100 chars |
| `email` | Valid email if present |
| `phone` | 6–25 chars, digits/space/`+()-.` only; no country assumption |
| URLs (`links`, `href`, `url`) | `http:`, `https:` or `mailto:` only; max 2,048 chars |
| `PartialDate` | year 1950–2100; month 1–12 |
| `DateRange` | `start` ≤ `end` when both are present (warning, not a block) |
| Text fields | Control characters stripped; max lengths per field; no HTML |
| Bullets | Max 1,000 chars each (soft warning above ~250 for readability) |
| Photo asset | JPEG/PNG only, ≤ 2 MB, re-encoded on import (removes metadata such as EXIF/GPS) |
| `accentColor` | `#RRGGBB`; must meet 3:1 contrast against white for headings |

**Severity levels:**

- **Errors** block export only when the output would be broken, for example a missing name.
- **Warnings** guide quality without blocking, for example a missing email or a very long bullet.
- **Info** messages are tips.

## 5. Default section headings

The default headings are standard ATS-recognizable terms: Professional Summary, Work Experience, Education, Technical Skills, Soft Skills, Projects, Certifications, Achievements, Languages, Publications, Volunteer Experience.

- Users may rename any section.
- The ATS engine warns when a renamed heading is non-standard, for example "My Journey" instead of "Work Experience".

## 6. Schema versioning and migrations

- Every persisted document carries `schemaVersion`.
- `migrate(unknownDoc) → ResumeDocument` applies ordered pure migration functions (`v1 → v2 → …`), followed by Zod validation.
- Migrations run on IndexedDB read, on backup import and on Dexie version upgrades.
- Every migration has fixture-based tests. Old fixtures are kept permanently.

## 7. Backup file format

```ts
type BackupFile = {
  format: 'applymate-backup';
  formatVersion: 1;
  exportedAt: ISODateTime;
  appVersion: string;
  profile?: Profile;
  resumes: ResumeDocument[];
  assets: { id: UUID; mimeType: 'image/jpeg' | 'image/png'; width: number; height: number; sha256: string; dataBase64: string }[];
  settings: { 'library.sort'?: 'updated' | 'title' | 'created' }; // user preferences only; API keys are NEVER exported
  setAside: { table: 'resumes' | 'profiles'; reason: string; record: unknown }[]; // records that could not be opened, unchanged
};
```

Implemented in `apps/web/src/repositories/backup.ts` (Phase 3 M4). A newer `formatVersion` is rejected with a message to update the app.

Import validates the whole file before writing anything. Conflicting IDs are handled as follows:

- **Add as copies:** imported resumes get new IDs.
- **Replace:** the local data is cleared, then the backup is restored.

## 8. Privacy notes

- All data lives in the browser's IndexedDB for this site. Nothing is transmitted without a user action.
- Optional regional fields (photo, DOB, nationality) are off by default, and each one shows a short explanation when enabled.
- The test suite uses **synthetic fixtures only** (`packages/resume-schema/fixtures`). Real resumes must never be committed (enforced by `.gitignore` conventions and review).

## 9. Future (sync) extensions — not in v1

- `deletedAt` tombstones for sync deletion propagation.
- `ownerId`, `deviceId` and server revision fields.
- Field-level conflict resolution for concurrent edits on two devices.

The repository interfaces (SYSTEM_ARCHITECTURE.md §4.2) are where these are introduced.
