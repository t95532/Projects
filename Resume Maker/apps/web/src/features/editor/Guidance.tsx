import { createContext, useContext, useState, useRef } from 'react';
import { newId, type ResumeDocument } from '@applymate/resume-schema';
import { Button } from '../../components/ui/Button.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useEditor, type Edit } from './context.ts';
import { cleanText } from './docOps.ts';
import {
  addSuggestedSkill,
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

export function RoleGuidance({
  doc,
  edit,
  guide,
  stage,
  onStage,
}: {
  doc: ResumeDocument;
  edit: Edit<ResumeDocument>;
  guide: Guide;
  stage: Stage;
  onStage: (value: Stage) => void;
}) {
  const [choice, setChoice] = useState<string>();
  const { announce } = useEditor();
  const section = doc.sections.find((s) => s.kind === 'technicalSkills');
  const groups = section?.groups ?? [];
  const groupId =
    choice !== undefined && (choice === '' || groups.some((g) => g.id === choice))
      ? choice
      : (groups.find((g) => !g.name?.trim() && g.skills.length < 100)?.id ??
        (groups.length >= 30 ? (groups[0]?.id ?? '') : ''));
  const { error } = skillDestination(doc, groupId);
  const selected = savedSkills(doc);
  const hasRole = Boolean(doc.targetRole?.trim());
  function add(skill: string) {
    const ids = { group: newId(), section: newId() };
    edit({ label: 'Add ' + skill }, (current) => addSuggestedSkill(current, skill, groupId, ids));
    if (!groupId) setChoice(ids.group);
    announce(skill + ' added to technical skills. Use Undo to remove it.');
  }
  return (
    <div className="space-y-4 rounded-card bg-primary-subtle p-4">
      <div>
        <h3 className="font-semibold text-ink">Skill suggestions</h3>
        {!hasRole ? (
          <p className="mt-1 text-sm text-ink-muted">
            Enter a target role above, such as Data Scientist, to see skills you can add.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-muted" aria-live="polite">
              {guide === general ? 'Showing general skills for an unrecognised title.' : guide.role + ' skills.'} Select
              only skills you can demonstrate. A tick means the skill is already listed.
            </p>
            {groups.length > 0 && (
              <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium">
                Add skills to
                <select
                  className="min-h-11 min-w-0 flex-1 basis-44 rounded-control border border-line-strong bg-canvas px-2 text-base"
                  value={groupId}
                  onChange={(e) => setChoice(e.target.value)}
                >
                  {groups.map((g, i) => (
                    <option key={g.id} value={g.id}>
                      {g.name?.trim() || 'Skill group ' + (i + 1)}
                    </option>
                  ))}
                  {groups.length < 30 && <option value="">New skill group</option>}
                </select>
              </label>
            )}
            {!groups.length && <p className="mt-2 text-sm text-ink-muted">Your selections go into Technical Skills.</p>}
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {guide.skills.map((skill) => {
                const listed = includesSkill(selected, skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-label={listed ? skill + ' already listed' : 'Add ' + skill}
                    aria-disabled={listed || !!error}
                    onClick={() => {
                      if (!listed && !error) add(skill);
                    }}
                    className={`min-h-11 max-w-full cursor-pointer rounded-full border px-3 text-sm font-medium wrap-anywhere aria-disabled:cursor-default ${listed ? 'border-primary bg-primary text-on-primary' : 'border-line-strong bg-canvas text-primary hover:border-primary'}`}
                  >
                    <span aria-hidden="true">{listed ? '✓' : '+'}</span> {skill}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      <fieldset className="min-w-0 border-t border-line-subtle pt-2">
        <legend className="pr-2 text-sm font-semibold">
          Career guidance <span className="font-normal text-ink-muted">· This session</span>
        </legend>
        <div className="flex flex-wrap gap-1">
          {stages.map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={s === stage}
              onClick={() => onStage(s)}
              className="min-h-11 cursor-pointer rounded-control px-3 text-sm font-semibold text-ink aria-pressed:bg-primary aria-pressed:text-on-primary"
            >
              {s}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-2 text-sm leading-relaxed text-ink-muted">
          {stageTips[stage]}
        </p>
      </fieldset>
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
    <div className="rounded-control bg-primary-subtle p-3 text-sm text-ink">
      <p>
        <strong>{labels[kind][0]?.toUpperCase() + labels[kind].slice(1)} tip</strong>
      </p>
      <p className="mt-1 leading-relaxed">{hint}</p>
      <p className="mt-2 text-ink-muted">
        <strong>Example</strong> · {example}
      </p>
      <button
        type="button"
        ref={toggle}
        aria-expanded={open}
        className="mt-1 min-h-11 cursor-pointer font-semibold text-primary underline underline-offset-4"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide prompts' : kind === 'achievement' ? 'Draft an achievement' : 'Draft a ' + labels[kind]}
      </button>
      {open && (
        <div className="mt-2 space-y-3">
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
