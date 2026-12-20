/** Forms for each section kind (RESUME_DATA_MODEL.md §2). Limits mirror packages/resume-schema/src/schema.ts. */
import {
  newId,
  type Bullet,
  type RichText,
  type AchievementItem,
  type CertificationItem,
  type CustomItem,
  type EducationItem,
  type ExperienceItem,
  type LanguageItem,
  type ProjectItem,
  type PublicationItem,
  type SectionKind,
  type SectionOf,
  type SkillGroup,
  type VolunteerItem,
} from '@applymate/resume-schema';
import type { ReactNode } from 'react';
import type { Edit } from './context.ts';
import { WritingCoach } from './Guidance.tsx';
import { optional, richToPlain, plainToRich } from './docOps.ts';
import {
  BulletsField,
  BULLETS_MAX,
  DateRangeField,
  EditorTextField,
  ListField,
  NativeSelectField,
  RichTextField,
  SingleDateField,
  type NativeOption,
} from './fields.tsx';
import { fieldDomId } from './issues.ts';
import { ItemList } from './ItemList.tsx';

export type FormProps<K extends SectionKind> = {
  section: SectionOf<K>;
  edit: Edit<SectionOf<K>>;
  path: readonly string[];
};

function itemsEdit<S extends { items: unknown[] }>(edit: Edit<S>): Edit<S['items']> {
  return (meta, fn) => edit(meta, (s) => ({ ...s, items: fn(s.items) }));
}

const pick = <T extends string>(list: readonly T[], v: string): T | undefined => list.find((x) => x === v);
const join = (...parts: (string | undefined)[]) => parts.filter((p) => p?.trim()).join(', ');

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function room(content: RichText = []) {
  return content.length >= 50 ? 0 : 2000 - richToPlain(content).length - (content.length ? 1 : 0);
}
function append(content: RichText = [], text: string): RichText {
  if (text.length > room(content)) return content;
  return [...content, ...plainToRich((content.length ? ' ' : '') + text)];
}
function BulletCoach({
  kind,
  bullets,
  edit,
}: {
  kind: 'project' | 'experience';
  bullets: Bullet[];
  edit: Edit<Bullet[]>;
}) {
  return (
    <WritingCoach
      kind={kind}
      current={bullets.map((b) => richToPlain(b.content)).join('\n')}
      remaining={bullets.length >= BULLETS_MAX ? 0 : 1000}
      onAdd={(text) => {
        const b: Bullet = { id: newId(), content: plainToRich(text), origin: 'user' };
        edit({ label: 'Add guided bullet' }, (list) => (list.length >= BULLETS_MAX ? list : [...list, b]));
      }}
    />
  );
}
const TECH_HELP = 'Separate with commas, for example: Python, SQL, Power BI.';

// ── Summary ─────────────────────────────────────────────────────────
export function SummaryForm({ section, edit, path }: FormProps<'summary'>) {
  return (
    <>
      <RichTextField
        path={[...path, 'content']}
        label="Summary"
        description="Two to four sentences about your experience, strengths and the role you want."
        value={section.content}
        max={2000}
        rows={5}
        onChange={(content, meta) => edit(meta, (s) => ({ ...s, content }))}
      />
      <WritingCoach
        kind="summary"
        current={richToPlain(section.content)}
        remaining={room(section.content)}
        onAdd={(text) =>
          edit({ label: 'Append summary sentence' }, (s) => ({
            ...s,
            content: append(s.content, text),
            origin: 'user',
          }))
        }
      />
    </>
  );
}

// ── Experience ──────────────────────────────────────────────────────
const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'freelance'] as const;
const EMPLOYMENT_OPTIONS: NativeOption[] = [
  { value: '', label: 'Not specified' },
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'freelance', label: 'Freelance' },
];

export function ExperienceForm({ section, edit, path }: FormProps<'experience'>) {
  return (
    <ItemList<ExperienceItem>
      path={path}
      items={section.items}
      noun="position"
      firstField="role"
      describe={(i) => join(i.role, i.organization)}
      create={() => ({ id: newId(), role: '', organization: '', dates: {}, bullets: [] })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'role']}
              label="Job title"
              value={item.role}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, role: v }))}
            />
            <EditorTextField
              path={[...p, 'organization']}
              label="Employer"
              value={item.organization}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, organization: v }))}
            />
            <EditorTextField
              path={[...p, 'location']}
              label="Location"
              value={item.location}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, location: optional(v) }))}
            />
            <NativeSelectField
              id={fieldDomId([...p, 'employmentType'])}
              label="Employment type"
              value={item.employmentType ?? ''}
              options={EMPLOYMENT_OPTIONS}
              onChange={(v) =>
                update({ label: 'Edit employment type' }, (x) => ({ ...x, employmentType: pick(EMPLOYMENT_TYPES, v) }))
              }
            />
          </Grid>
          <DateRangeField
            path={[...p, 'dates']}
            value={item.dates}
            currentLabel="I currently work here"
            onChange={(dates, m) => update(m, (x) => ({ ...x, dates: dates ?? {} }))}
          />
          <BulletsField
            path={p}
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
          <BulletCoach
            kind="experience"
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
          <ListField
            path={[...p, 'technologies']}
            label="Technologies (optional)"
            description={TECH_HELP}
            value={item.technologies ?? []}
            max={50}
            onChange={(v, m) => update(m, (x) => ({ ...x, technologies: v.length ? v : undefined }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Education ───────────────────────────────────────────────────────
export function EducationForm({ section, edit, path }: FormProps<'education'>) {
  return (
    <ItemList<EducationItem>
      path={path}
      items={section.items}
      noun="qualification"
      firstField="qualification"
      describe={(i) => join(i.qualification, i.institution)}
      create={() => ({ id: newId(), institution: '', qualification: '', dates: {}, bullets: [] })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'qualification']}
              label="Degree or qualification"
              value={item.qualification}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, qualification: v }))}
            />
            <EditorTextField
              path={[...p, 'institution']}
              label="School or university"
              value={item.institution}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, institution: v }))}
            />
            <EditorTextField
              path={[...p, 'field']}
              label="Field of study"
              value={item.field}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, field: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'location']}
              label="Location"
              value={item.location}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, location: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'grade']}
              label="Grade (optional)"
              description="For example: First Class, 3.8 GPA, 8.6 CGPA."
              value={item.grade}
              max={60}
              onChange={(v, m) => update(m, (x) => ({ ...x, grade: optional(v) }))}
            />
          </Grid>
          <DateRangeField
            path={[...p, 'dates']}
            value={item.dates}
            currentLabel="I am currently studying here"
            onChange={(dates, m) => update(m, (x) => ({ ...x, dates: dates ?? {} }))}
          />
          <BulletsField
            path={p}
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Skills (technical and soft) ─────────────────────────────────────
/** Technical and soft skills share this form; the caller supplies an edit of the section's `groups`. */
export function SkillsForm({
  groups,
  editGroups,
  path,
}: {
  groups: SkillGroup[];
  editGroups: Edit<SkillGroup[]>;
  path: readonly string[];
}) {
  return (
    <ItemList<SkillGroup>
      path={path}
      items={groups}
      noun="skill group"
      firstField="name"
      max={30}
      describe={(g) => g.name ?? ''}
      create={() => ({ id: newId(), skills: [] })}
      edit={editGroups}
    >
      {(group, { path: p, update }) => (
        <>
          <EditorTextField
            path={[...p, 'name']}
            label="Group name (optional)"
            description="For example: Programming, Data tools, Cloud. Leave blank for a single list."
            value={group.name}
            max={80}
            onChange={(v, m) => update(m, (g) => ({ ...g, name: optional(v) }))}
          />
          <ListField
            path={[...p, 'skills']}
            label="Skills"
            description="Separate with commas."
            value={group.skills}
            max={100}
            onChange={(v, m) => update(m, (g) => ({ ...g, skills: v }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Projects ────────────────────────────────────────────────────────
export function ProjectsForm({ section, edit, path }: FormProps<'projects'>) {
  return (
    <ItemList<ProjectItem>
      path={path}
      items={section.items}
      noun="project"
      firstField="name"
      describe={(i) => i.name}
      create={() => ({ id: newId(), name: '', bullets: [] })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'name']}
              label="Project name"
              value={item.name}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, name: v }))}
            />
            <EditorTextField
              path={[...p, 'role']}
              label="Your role (optional)"
              value={item.role}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, role: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'url']}
              label="Link (optional)"
              description="Starts with https://"
              type="url"
              value={item.url}
              max={2048}
              onChange={(v, m) => update(m, (x) => ({ ...x, url: optional(v) }))}
            />
          </Grid>
          <DateRangeField
            path={[...p, 'dates']}
            value={item.dates}
            optional
            currentLabel="Ongoing"
            onChange={(dates, m) => update(m, (x) => ({ ...x, dates }))}
          />
          <BulletsField
            path={p}
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
          <BulletCoach
            kind="project"
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
          <ListField
            path={[...p, 'technologies']}
            label="Technologies (optional)"
            description={TECH_HELP}
            value={item.technologies ?? []}
            max={50}
            onChange={(v, m) => update(m, (x) => ({ ...x, technologies: v.length ? v : undefined }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Certifications ──────────────────────────────────────────────────
export function CertificationsForm({ section, edit, path }: FormProps<'certifications'>) {
  return (
    <ItemList<CertificationItem>
      path={path}
      items={section.items}
      noun="certification"
      firstField="name"
      describe={(i) => i.name}
      create={() => ({ id: newId(), name: '' })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'name']}
              label="Certification name"
              value={item.name}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, name: v }))}
            />
            <EditorTextField
              path={[...p, 'issuer']}
              label="Issued by (optional)"
              value={item.issuer}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, issuer: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'credentialId']}
              label="Credential ID (optional)"
              value={item.credentialId}
              max={100}
              onChange={(v, m) => update(m, (x) => ({ ...x, credentialId: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'url']}
              label="Verification link (optional)"
              description="Starts with https://"
              type="url"
              value={item.url}
              max={2048}
              onChange={(v, m) => update(m, (x) => ({ ...x, url: optional(v) }))}
            />
          </Grid>
          <Grid>
            <SingleDateField
              path={[...p, 'date']}
              legend="Date issued"
              value={item.date}
              onChange={(d, m) => update(m, (x) => ({ ...x, date: d }))}
            />
            <SingleDateField
              path={[...p, 'expires']}
              legend="Expiry date"
              value={item.expires}
              onChange={(d, m) => update(m, (x) => ({ ...x, expires: d }))}
            />
          </Grid>
        </>
      )}
    </ItemList>
  );
}

// ── Achievements ────────────────────────────────────────────────────
export function AchievementsForm({ section, edit, path }: FormProps<'achievements'>) {
  return (
    <ItemList<AchievementItem>
      path={path}
      items={section.items}
      noun="achievement"
      firstField="title"
      describe={(i) => i.title}
      create={() => ({ id: newId(), title: '' })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <EditorTextField
            path={[...p, 'title']}
            label="Achievement"
            value={item.title}
            max={200}
            onChange={(v, m) => update(m, (x) => ({ ...x, title: v }))}
          />
          <SingleDateField
            path={[...p, 'date']}
            legend="Date"
            value={item.date}
            onChange={(d, m) => update(m, (x) => ({ ...x, date: d }))}
          />
          <RichTextField
            path={[...p, 'description']}
            label="Details (optional)"
            value={item.description}
            max={2000}
            rows={3}
            onChange={(c, m) => update(m, (x) => ({ ...x, description: c.length ? c : undefined }))}
          />
          <WritingCoach
            kind="achievement"
            current={richToPlain(item.description)}
            remaining={room(item.description)}
            onAdd={(text) =>
              update({ label: 'Append achievement details' }, (x) => ({
                ...x,
                description: append(x.description, text),
              }))
            }
          />
        </>
      )}
    </ItemList>
  );
}

// ── Languages ───────────────────────────────────────────────────────
const PROFICIENCY = ['native', 'fluent', 'professional', 'intermediate', 'basic'] as const;
const PROFICIENCY_OPTIONS: NativeOption[] = [
  { value: '', label: 'Not specified' },
  { value: 'native', label: 'Native' },
  { value: 'fluent', label: 'Fluent' },
  { value: 'professional', label: 'Professional working' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'basic', label: 'Basic' },
];

export function LanguagesForm({ section, edit, path }: FormProps<'languages'>) {
  return (
    <ItemList<LanguageItem>
      path={path}
      items={section.items}
      noun="language"
      firstField="language"
      describe={(i) => i.language}
      create={() => ({ id: newId(), language: '' })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <Grid>
          <EditorTextField
            path={[...p, 'language']}
            label="Language"
            value={item.language}
            max={60}
            onChange={(v, m) => update(m, (x) => ({ ...x, language: v }))}
          />
          <NativeSelectField
            id={fieldDomId([...p, 'proficiency'])}
            label="Proficiency"
            value={item.proficiency ?? ''}
            options={PROFICIENCY_OPTIONS}
            onChange={(v) =>
              update({ label: 'Edit proficiency' }, (x) => ({ ...x, proficiency: pick(PROFICIENCY, v) }))
            }
          />
        </Grid>
      )}
    </ItemList>
  );
}

// ── Publications ────────────────────────────────────────────────────
export function PublicationsForm({ section, edit, path }: FormProps<'publications'>) {
  return (
    <ItemList<PublicationItem>
      path={path}
      items={section.items}
      noun="publication"
      firstField="title"
      describe={(i) => i.title}
      create={() => ({ id: newId(), title: '' })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'title']}
              label="Title"
              value={item.title}
              max={300}
              onChange={(v, m) => update(m, (x) => ({ ...x, title: v }))}
            />
            <EditorTextField
              path={[...p, 'publisher']}
              label="Publisher or journal (optional)"
              value={item.publisher}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, publisher: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'authors']}
              label="Authors (optional)"
              value={item.authors}
              max={500}
              onChange={(v, m) => update(m, (x) => ({ ...x, authors: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'url']}
              label="Link (optional)"
              description="Starts with https://"
              type="url"
              value={item.url}
              max={2048}
              onChange={(v, m) => update(m, (x) => ({ ...x, url: optional(v) }))}
            />
          </Grid>
          <SingleDateField
            path={[...p, 'date']}
            legend="Publication date"
            value={item.date}
            onChange={(d, m) => update(m, (x) => ({ ...x, date: d }))}
          />
          <RichTextField
            path={[...p, 'description']}
            label="Summary (optional)"
            value={item.description}
            max={2000}
            rows={3}
            onChange={(c, m) => update(m, (x) => ({ ...x, description: c.length ? c : undefined }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Volunteer ───────────────────────────────────────────────────────
export function VolunteerForm({ section, edit, path }: FormProps<'volunteer'>) {
  return (
    <ItemList<VolunteerItem>
      path={path}
      items={section.items}
      noun="volunteer role"
      firstField="role"
      describe={(i) => join(i.role, i.organization)}
      create={() => ({ id: newId(), role: '', organization: '', dates: {}, bullets: [] })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'role']}
              label="Role"
              value={item.role}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, role: v }))}
            />
            <EditorTextField
              path={[...p, 'organization']}
              label="Organisation"
              value={item.organization}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, organization: v }))}
            />
          </Grid>
          <DateRangeField
            path={[...p, 'dates']}
            value={item.dates}
            currentLabel="I currently volunteer here"
            onChange={(dates, m) => update(m, (x) => ({ ...x, dates: dates ?? {} }))}
          />
          <BulletsField
            path={p}
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
        </>
      )}
    </ItemList>
  );
}

// ── Custom ──────────────────────────────────────────────────────────
export function CustomForm({ section, edit, path }: FormProps<'custom'>) {
  return (
    <ItemList<CustomItem>
      path={path}
      items={section.items}
      noun="entry"
      firstField="title"
      describe={(i) => i.title ?? ''}
      create={() => ({ id: newId(), bullets: [] })}
      edit={itemsEdit(edit)}
    >
      {(item, { path: p, update }) => (
        <>
          <Grid>
            <EditorTextField
              path={[...p, 'title']}
              label="Title (optional)"
              value={item.title}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, title: optional(v) }))}
            />
            <EditorTextField
              path={[...p, 'subtitle']}
              label="Subtitle (optional)"
              value={item.subtitle}
              max={200}
              onChange={(v, m) => update(m, (x) => ({ ...x, subtitle: optional(v) }))}
            />
          </Grid>
          <DateRangeField
            path={[...p, 'dates']}
            value={item.dates}
            optional
            currentLabel="Ongoing"
            onChange={(dates, m) => update(m, (x) => ({ ...x, dates }))}
          />
          <BulletsField
            path={p}
            bullets={item.bullets}
            edit={(m, fn) => update(m, (x) => ({ ...x, bullets: fn(x.bullets) }))}
          />
        </>
      )}
    </ItemList>
  );
}
