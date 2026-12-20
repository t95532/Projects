import { createContext, useContext, useState, useRef } from 'react';
import { newId, type ResumeDocument } from '@applymate/resume-schema';
import { DialogTrigger } from 'react-aria-components';
import { Dialog } from '../../components/ui/Dialog.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useEditor, type Edit } from './context.ts';
import { cleanText } from './docOps.ts';
import {
  addSuggestedSkill,
  removeSuggestedSkill,
  skillOptions,
  guides,
  general,
  includesSkill,
  savedSkills,
  skillDestination,
  stages,
  stageTips,
  writingHint,
  type Guide,
  type Stage,
} from './roleGuidance.ts';

export const GuidanceContext = createContext<{ stage: Stage; guide: Guide }>({ stage: 'General', guide: general });

// Only an open picker needs to observe the whole document.
export const SkillDocument = createContext<ResumeDocument | null>(null);
type PickerProps = { edit: Edit<ResumeDocument>; guide: Guide };

export function SkillPicker({ edit, guide, compact = false }: PickerProps & { compact?: boolean }) {
  return (
    <DialogTrigger>
      <Button variant="secondary">
        {compact ? 'Manage technical skills' : 'Skill suggestions'}
        {!compact && guide !== general && (
          <span className="ml-2 rounded-full bg-primary-subtle px-2 text-xs text-primary">{guide.skills.length}</span>
        )}
      </Button>
      <Dialog title="Skill suggestions">
        {({ close }) => <SkillChoices edit={edit} guide={guide} close={close} />}
      </Dialog>
    </DialogTrigger>
  );
}

function SkillChoices({ edit, guide, close }: PickerProps & { close: () => void }) {
  const [choice, setChoice] = useState<string>();
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState(guide);
  const [message, setMessage] = useState('');
  const doc = useContext(SkillDocument);
  if (!doc) throw new Error('Skill choices require an open resume');
  const section = doc.sections.find((s) => s.kind === 'technicalSkills');
  const groups = section?.groups ?? [];
  const groupId =
    choice !== undefined && (choice === '' || groups.some((g) => g.id === choice)) ? choice : (groups[0]?.id ?? '');
  const { group, error } = skillDestination(doc, groupId);
  const chosen = group?.skills ?? [];
  const selected = savedSkills(doc);
  const technologies = doc.sections.flatMap((s) =>
    s.visible && (s.kind === 'experience' || s.kind === 'projects') ? s.items.flatMap((i) => i.technologies ?? []) : [],
  );
  const options = skillOptions(family, query, chosen, technologies);
  const active = new Set(chosen.map((s) => s.trim().toLowerCase().replace(/\s+/g, ' ')));
  function toggle(skill: string, listed: boolean) {
    if (listed) {
      edit({ label: 'Remove ' + skill }, (current) => removeSuggestedSkill(current, skill, groupId));
      setMessage(skill + ' removed.');
    } else {
      const ids = { group: newId(), section: newId() };
      edit({ label: 'Add ' + skill }, (current) => addSuggestedSkill(current, skill, groupId, ids));
      if (!groupId) setChoice(ids.group);
      setMessage(skill + ' added.');
    }
  }
  const selectClass =
    'mt-1 min-h-11 w-full min-w-0 rounded-control border border-line-strong bg-surface px-2 text-base font-normal';
  return (
    <div className="space-y-3 sm:space-y-4">
      <p className="text-sm text-ink-muted">
        Select a skill to add it, or select it again to remove it. Changes save automatically.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-semibold">
          Role family
          <select
            value={family.role}
            className={selectClass}
            onChange={(e) => {
              setFamily(guides.find((g) => g.role === e.target.value) ?? general);
              setQuery('');
            }}
          >
            <option value={general.role}>Choose a role</option>
            {guides
              .toSorted((a, b) => a.role.localeCompare(b.role))
              .map((g) => (
                <option key={g.role} value={g.role}>
                  {g.role}
                </option>
              ))}
          </select>
        </label>
        <label className="min-w-0 text-sm font-semibold">
          Skill group
          <select
            className={selectClass}
            value={groupId}
            onChange={(e) => {
              setChoice(e.target.value);
              setMessage('');
            }}
          >
            {groups.map((g, i) => (
              <option key={g.id} value={g.id}>
                {g.name?.trim() || 'Group ' + (i + 1)}
              </option>
            ))}
            {groups.length < 30 && <option value="">New skill group</option>}
          </select>
        </label>
      </div>
      <TextField
        label="Search all skills"
        value={query}
        maxLength={80}
        onChange={setQuery}
        placeholder="Try Python or Excel"
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div>
        <p className="mb-2 text-sm font-semibold">
          {query.trim()
            ? 'Search results'
            : family === general
              ? 'Your skills and tools'
              : 'Suggested for ' + family.role}
        </p>
        <div className="flex flex-wrap gap-2 p-1">
          {options.map((skill) => {
            const listed = includesSkill(active, skill);
            const elsewhere = !listed && includesSkill(selected, skill);
            const blocked = listed ? !section?.visible : elsewhere || !!error;
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={listed}
                aria-label={elsewhere ? skill + ' in another group' : (listed ? 'Remove ' : 'Add ') + skill}
                disabled={blocked}
                onClick={() => toggle(skill, listed)}
                className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-3 text-sm font-medium text-primary hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary disabled:cursor-default disabled:opacity-70"
              >
                <span className="min-w-0 wrap-anywhere">{skill}</span>
                <span aria-hidden="true">{elsewhere ? 'Listed elsewhere' : listed ? '×' : '+'}</span>
              </button>
            );
          })}
          {!options.length && (
            <p className="text-sm text-ink-muted">
              {query.trim()
                ? 'No matches. You can type any skill in Technical Skills.'
                : 'Choose a role family or search for a skill to get started.'}
            </p>
          )}
        </div>
      </div>
      <div className="sticky -bottom-4 flex items-center justify-between gap-2 border-t border-line-subtle bg-canvas py-3 sm:-bottom-6">
        <output className="text-sm text-ink-muted wrap-anywhere">
          <span className="sr-only">{message} </span>
          {chosen.length} selected in this group
        </output>
        <Button onPress={close}>Done</Button>
      </div>
    </div>
  );
}

export function RoleGuidance({
  stage,
  onStage,
  ...props
}: PickerProps & { stage: Stage; onStage: (value: Stage) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-3">
      <SkillPicker {...props} />
      <label className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-ink-muted">
        Career stage
        <select
          className="min-h-11 min-w-0 rounded-control border border-line-strong bg-surface px-2 text-base text-ink"
          value={stage}
          onChange={(e) => onStage(stages.find((s) => s === e.target.value) ?? 'General')}
        >
          {stages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

type WritingKind = 'summary' | 'project' | 'achievement' | 'experience';
const labels = { summary: 'summary', project: 'project bullet', achievement: 'achievement', experience: 'work bullet' };
const lead: Record<Stage, string> = {
  General: 'Your professional focus',
  Fresher: 'Your degree or training',
  Experienced: 'Your role and area of expertise',
  'Career change': 'Your previous field and new direction',
};
const sampleLead: Record<Stage, string> = {
  General: 'Professional',
  Fresher: 'Recent graduate',
  Experienced: 'Experienced professional',
  'Career change': 'Operations professional transitioning',
};
const endSentence = (s: string) => (/[.!?]$/.test(s) ? s : s + '.');

export function WritingCoach({
  kind,
  current,
  remaining,
  onAdd,
}: {
  kind: WritingKind;
  current: string;
  remaining: number;
  onAdd: (text: string) => void;
}) {
  const { stage, guide } = useContext(GuidanceContext);
  const { announce } = useEditor();
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [last, setLast] = useState('');
  const summary = kind === 'summary';
  const toggle = useRef<HTMLButtonElement>(null);
  const focus =
    guide === general
      ? stage === 'Career change'
        ? ' to a new field'
        : ''
      : (stage === 'Career change' ? ' to ' : ' focused on ') + guide.role;
  const action = guide.action + ' using ' + guide.method + '.';
  const example = summary
    ? `${sampleLead[stage]}${focus}. ${action}`
    : kind === 'achievement'
      ? `${guide.outcome}. ${action}`
      : kind === 'project'
        ? action
        : `${action} ${guide.outcome}.`;
  const a = first
    .trim()
    .replace(/[.,]+$/, '')
    .trim();
  const b = second
    .trim()
    .replace(/[.,]+$/, '')
    .trim();
  const c = last.trim();
  const sentence =
    a && b && c
      ? summary
        ? `${a} with experience in ${b}. ${endSentence(c)}`
        : `${a} using ${b}. ${endSentence(c)}`
      : '';
  const duplicate = !!sentence && current.includes(sentence);
  const hint = summary
    ? stage === 'General'
      ? 'Lead with your focus, a relevant skill and one example of your work.'
      : stageTips[stage]
    : writingHint(current, stage);
  return (
    <div className="text-sm text-ink">
      <button
        type="button"
        ref={toggle}
        aria-expanded={open}
        className="min-h-11 cursor-pointer font-semibold text-primary hover:underline underline-offset-4"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide prompts' : kind === 'achievement' ? 'Draft an achievement' : 'Draft a ' + labels[kind]}
      </button>
      {open && (
        <div className="space-y-3 rounded-control bg-primary-subtle p-3">
          <p className="leading-relaxed">{hint}</p>
          {guide !== general && (
            <p className="text-ink-muted">
              <strong>Example</strong> · {example}
            </p>
          )}
          <p>Use your own facts. Only the text you confirm below will be saved.</p>
          <TextField
            label={summary ? lead[stage] : 'What you did'}
            description={
              summary
                ? 'Start with a noun phrase, such as “Commerce graduate”.'
                : 'Start with an action verb, such as “Built a reporting tool”.'
            }
            value={first}
            maxLength={180}
            onChange={(v) => setFirst(cleanText(v, 180))}
          />
          <TextField
            label={summary ? 'Relevant skills' : 'Tools or methods'}
            value={second}
            maxLength={180}
            onChange={(v) => setSecond(cleanText(v, 180))}
          />
          <TextField
            label={summary ? 'An example of your work' : 'What changed'}
            description="Write one complete sentence. Include figures only when you can verify them."
            value={last}
            maxLength={400}
            onChange={(v) => setLast(cleanText(v, 400))}
          />
          {sentence && <p className="rounded-control bg-canvas p-3 wrap-anywhere">{sentence}</p>}
          {duplicate ? (
            <p>Already included.</p>
          ) : remaining <= 0 || sentence.length > remaining ? (
            <p>There is not enough room. Shorten the draft or edit the existing text.</p>
          ) : null}
          <Button
            variant="secondary"
            isDisabled={!sentence || duplicate || sentence.length > remaining}
            onPress={() => {
              if (!sentence || duplicate || sentence.length > remaining) return;
              onAdd(sentence);
              setFirst('');
              setSecond('');
              setLast('');
              setOpen(false);
              toggle.current?.focus();
              announce('Sentence added. Use Undo to remove it.');
            }}
          >
            {summary ? 'Add to summary' : kind === 'achievement' ? 'Add to details' : 'Add as new bullet'}
          </Button>
        </div>
      )}
    </div>
  );
}
