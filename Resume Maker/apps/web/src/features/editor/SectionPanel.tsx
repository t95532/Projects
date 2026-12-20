import { DEFAULT_SECTION_TITLES, type Section, type SectionKind, type SectionOf } from '@applymate/resume-schema';
import { memo } from 'react';
import { Switch } from '../../components/ui/Checkbox.tsx';
import { useEditor } from './context.ts';
import { IconButton, icons } from '../../components/ui/IconButton.tsx';
import type { ChangeMeta, Edit } from './context.ts';
import { forKind, sectionTitle } from './docOps.ts';
import { EditorTextField } from './fields.tsx';
import { fieldDomId } from './issues.ts';
import {
  AchievementsForm,
  CertificationsForm,
  CustomForm,
  EducationForm,
  ExperienceForm,
  LanguagesForm,
  ProjectsForm,
  PublicationsForm,
  SkillsForm,
  SummaryForm,
  VolunteerForm,
} from './sectionForms.tsx';

export type SectionCommands = {
  editSection: (id: string, meta: ChangeMeta, fn: (s: Section) => Section) => void;
  move: (id: string, delta: -1 | 1) => void;
  remove: (id: string) => void;
  toggleCollapsed: (id: string) => void;
};

/** DOM id of the section's expand/collapse button (focus target after add/move). */
export const sectionToggleId = (sectionId: string) => `${fieldDomId(['sections', sectionId])}-toggle`;

function SkillShortcut() {
  const { focusLater } = useEditor();
  return (
    <button
      type="button"
      className="min-h-11 cursor-pointer text-sm font-semibold text-primary underline underline-offset-4"
      onClick={() => focusLater([fieldDomId(['targetRole'])])}
    >
      See skill suggestions by target role
    </button>
  );
}

function SectionForm({ section, commands }: { section: Section; commands: SectionCommands }) {
  const path = ['sections', section.id];
  const editFor =
    <K extends SectionKind>(kind: K): Edit<SectionOf<K>> =>
    (meta, fn) =>
      commands.editSection(section.id, meta, forKind(kind, fn));
  switch (section.kind) {
    case 'summary':
      return <SummaryForm section={section} edit={editFor('summary')} path={path} />;
    case 'experience':
      return <ExperienceForm section={section} edit={editFor('experience')} path={path} />;
    case 'education':
      return <EducationForm section={section} edit={editFor('education')} path={path} />;
    case 'technicalSkills':
    case 'softSkills': {
      return (
        <SkillsForm
          groups={section.groups}
          editGroups={(meta, fn) =>
            commands.editSection(section.id, meta, (s) =>
              s.kind === 'technicalSkills' || s.kind === 'softSkills' ? { ...s, groups: fn(s.groups) } : s,
            )
          }
          path={path}
        />
      );
    }
    case 'projects':
      return <ProjectsForm section={section} edit={editFor('projects')} path={path} />;
    case 'certifications':
      return <CertificationsForm section={section} edit={editFor('certifications')} path={path} />;
    case 'achievements':
      return <AchievementsForm section={section} edit={editFor('achievements')} path={path} />;
    case 'languages':
      return <LanguagesForm section={section} edit={editFor('languages')} path={path} />;
    case 'publications':
      return <PublicationsForm section={section} edit={editFor('publications')} path={path} />;
    case 'volunteer':
      return <VolunteerForm section={section} edit={editFor('volunteer')} path={path} />;
    case 'custom':
      return <CustomForm section={section} edit={editFor('custom')} path={path} />;
  }
}

type SectionPanelProps = {
  section: Section;
  index: number;
  count: number;
  collapsed: boolean;
  commands: SectionCommands;
};

/**
 * One resume section. Re-renders only when its own section, position or collapsed state changes
 * (or when inline checks change), so typing stays fast on long resumes.
 */
export const SectionPanel = memo(function SectionPanel({
  section,
  index,
  count,
  collapsed,
  commands,
}: SectionPanelProps) {
  const title = sectionTitle(section);
  const base = fieldDomId(['sections', section.id]);
  const bodyId = `${base}-body`;
  const isCustom = section.kind === 'custom';

  return (
    <section
      aria-labelledby={sectionToggleId(section.id)}
      className={`rounded-card border bg-surface ${section.visible ? 'border-line-strong' : 'border-dashed border-line-strong'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
        <h2 className="min-w-0 text-xl font-semibold text-ink">
          <button
            type="button"
            id={sectionToggleId(section.id)}
            aria-expanded={!collapsed}
            aria-controls={bodyId}
            onClick={() => commands.toggleCollapsed(section.id)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-1 text-left outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-focus"
          >
            {collapsed ? icons.chevronRight : icons.chevronDown}
            <span className="min-w-0 break-words">{title}</span>
            {section.visible ? null : (
              <span className="rounded-control bg-surface-sunken px-2 py-0.5 text-sm font-medium text-ink-muted">
                Hidden
              </span>
            )}
          </button>
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          <Switch
            id={`${base}-visible`}
            isSelected={section.visible}
            onChange={(visible) =>
              commands.editSection(section.id, { label: visible ? `Show ${title}` : `Hide ${title}` }, (s) => ({
                ...s,
                visible,
              }))
            }
            // Starts with the visible text (WCAG 2.5.3 Label in Name) and says which section.
            aria-label={`Show on resume: ${title}`}
          >
            <span className="text-sm">Show on resume</span>
          </Switch>
          <IconButton
            id={`${base}-up`}
            label={`Move ${title} up`}
            icon={icons.up}
            variant="ghost"
            isDisabled={index === 0}
            onPress={() => commands.move(section.id, -1)}
          />
          <IconButton
            id={`${base}-down`}
            label={`Move ${title} down`}
            icon={icons.down}
            variant="ghost"
            isDisabled={index === count - 1}
            onPress={() => commands.move(section.id, 1)}
          />
          <IconButton
            id={`${base}-remove`}
            label={`Remove ${title} section`}
            icon={icons.remove}
            variant="ghost"
            onPress={() => commands.remove(section.id)}
          />
        </div>
      </div>
      <div id={bodyId} hidden={collapsed} className="flex flex-col gap-5 border-t border-line-subtle p-3 sm:p-4">
        <EditorTextField
          path={['sections', section.id, 'title']}
          label="Section heading"
          isRequired={isCustom}
          description={
            isCustom
              ? 'Shown as the heading of this section.'
              : `Leave blank to use “${DEFAULT_SECTION_TITLES[section.kind]}”.`
          }
          value={section.title}
          max={80}
          onChange={(v, m) =>
            commands.editSection(section.id, m, (s) =>
              s.kind === 'custom' ? { ...s, title: v } : { ...s, title: v.trim() === '' ? undefined : v },
            )
          }
        />
        {section.kind === 'technicalSkills' && <SkillShortcut />}
        <SectionForm section={section} commands={commands} />
      </div>
    </section>
  );
});
