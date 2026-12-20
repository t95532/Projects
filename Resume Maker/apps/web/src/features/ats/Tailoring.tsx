import { useState } from 'react';
import { DialogTrigger } from 'react-aria-components';
import { DEFAULT_SECTION_TITLES, newId, sectionTitle, type ResumeDocument } from '@applymate/resume-schema';
import type { SkillMatch } from '@applymate/ats-engine';
import { Button } from '../../components/ui/Button.tsx';
import { Dialog } from '../../components/ui/Dialog.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import type { Edit } from '../editor/context.ts';
import { cleanText } from '../editor/docOps.ts';
import { addSuggestedSkill, includesSkill, savedSkills, skillDestination } from '../editor/roleGuidance.ts';

export type WritingTarget = 'summary' | 'experience' | 'projects';
export type TailorActions = {
  edit: Edit<ResumeDocument>;
  onCopy: (title: string, ad: string) => Promise<void>;
  canCopy: boolean;
  onGo: (kind: WritingTarget) => void;
};

export function CopyAction({ doc, ad, actions }: { doc: ResumeDocument; ad: string; actions: TailorActions }) {
  const [title, setTitle] = useState(() => doc.title.trim().slice(0, 105) + ' · Tailored');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function create() {
    if (!title.trim() || busy || !actions.canCopy) return;
    setBusy(true);
    setError(false);
    try {
      await actions.onCopy(title.trim(), ad);
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <div className="rounded-card border border-line-subtle bg-surface p-4">
      <p className="font-semibold wrap-anywhere">Editing {doc.title.trim() || 'Untitled resume'}</p>
      <p className="mb-3 mt-1 text-sm text-ink-muted">
        Make a copy before tailoring to keep this version unchanged. The job ad follows you until you reload or leave.
      </p>
      <DialogTrigger>
        <Button variant="secondary">Create tailored copy</Button>
        <Dialog title="Create tailored copy" isDismissable={!busy}>
          {({ close }) => (
            <div className="space-y-4">
              <TextField
                label="Copy name"
                maxLength={120}
                value={title}
                onChange={(s) => setTitle(cleanText(s, 120))}
              />
              <p className="text-sm text-ink-muted">
                Only the resume is saved. You choose which suggestions to use in the copy.
              </p>
              {!actions.canCopy && <output>Finish saving this resume before creating a copy.</output>}
              {error && <p role="alert">Could not save a copy. Check browser storage and try again.</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" isDisabled={busy} onPress={close}>
                  Cancel
                </Button>
                <Button isPending={busy} isDisabled={!title.trim() || !actions.canCopy} onPress={() => void create()}>
                  Create and open
                </Button>
              </div>
            </div>
          )}
        </Dialog>
      </DialogTrigger>
    </div>
  );
}

export function ConfirmSkill({
  match,
  doc,
  edit,
  close,
}: {
  match: SkillMatch;
  doc: ResumeDocument;
  edit: Edit<ResumeDocument>;
  close: () => void;
}) {
  const kind = match.category === 'soft' ? 'softSkills' : 'technicalSkills';
  const { section } = skillDestination(doc, '', kind);
  const groups = section?.groups ?? [];
  const [id, setId] = useState(
    () =>
      groups.find((g) => !g.name?.trim() && g.skills.length < 100)?.id ??
      (groups.length === 30 ? (groups[0]?.id ?? '') : ''),
  );
  const { error } = skillDestination(doc, id, kind);
  const name = match.skill === 'Go' ? 'Golang' : match.skill;
  const problem =
    error ||
    (includesSkill(savedSkills(doc), name)
      ? 'Already listed. Check the visibility of your skill groups in Content.'
      : '');
  return (
    <div className="space-y-4">
      <p>
        Add <strong>{name}</strong> to {section ? sectionTitle(section) : DEFAULT_SECTION_TITLES[kind]}? Only confirm if
        you can explain how you used this skill.
      </p>
      {groups.length > 0 && (
        <label className="block text-sm font-semibold">
          Skill group
          <select
            className="mt-1 min-h-11 w-full rounded-control border border-line-strong bg-surface px-2 text-base"
            value={id}
            onChange={(e) => setId(e.target.value)}
          >
            {groups.map((g, i) => (
              <option key={g.id} value={g.id}>
                {g.name || 'Group ' + (i + 1)}
              </option>
            ))}
            {groups.length < 30 && <option value="">New skill group</option>}
          </select>
        </label>
      )}
      {problem && (
        <p role="alert" className="text-sm">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onPress={close}>
          Cancel
        </Button>
        <Button
          isDisabled={!!problem}
          onPress={() => {
            const ids = { group: newId(), section: newId() };
            edit({ label: 'Add ' + name }, (current) => addSuggestedSkill(current, name, id, ids, kind));
            close();
          }}
        >
          Confirm skill
        </Button>
      </div>
    </div>
  );
}

export function SkillAction({
  doc,
  match,
  edit,
  onDismiss,
}: {
  doc: ResumeDocument;
  match: SkillMatch;
  edit: Edit<ResumeDocument>;
  onDismiss: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      <DialogTrigger>
        <Button variant="secondary" aria-label={'Add ' + match.skill}>
          Add
        </Button>
        <Dialog title={'Confirm ' + match.skill}>
          {({ close }) => <ConfirmSkill doc={doc} match={match} edit={edit} close={close} />}
        </Dialog>
      </DialogTrigger>
      <Button variant="ghost" aria-label={'Dismiss ' + match.skill} onPress={onDismiss}>
        Dismiss
      </Button>
    </div>
  );
}

const targets = ['summary', 'experience', 'projects'] as const;
export function WritingPlan({
  doc,
  found,
  missing,
  onGo,
}: {
  doc: ResumeDocument;
  found: SkillMatch[];
  missing: SkillMatch[];
  onGo: TailorActions['onGo'];
}) {
  const [hidden, setHidden] = useState<WritingTarget[]>([]);
  const evidence = found
    .slice(0, 2)
    .map((m) => m.skill)
    .join(' and ');
  const [selected, setSelected] = useState('');
  const choices = [...missing, ...found];
  const focus = choices.find((m) => m.skill === selected)?.skill ?? choices[0]?.skill;
  if (!focus) return null;
  const ideas = {
    summary: evidence
      ? 'Lead with your role and ' + evidence + '. Give one example of a result you can verify.'
      : 'If you have used ' + focus + ', explain where you used it and what you achieved.',
    experience:
      'If you used ' + focus + ' at work, try “Improved [process] using ' + focus + ', which [verified outcome].”',
    projects:
      'For a relevant project, try “Built [deliverable] using ' +
      focus +
      ' to solve [problem]. Tested it against [criteria].”',
  };
  return (
    <div className="space-y-2">
      <h4 className="font-semibold">Show how you used the skills</h4>
      <label className="block text-sm font-semibold">
        Skill to highlight
        <select
          className="mt-1 min-h-11 w-full rounded-control border border-line-strong bg-surface px-2 text-base font-normal"
          value={focus}
          onChange={(e) => setSelected(e.target.value)}
        >
          {choices.map((m) => (
            <option key={m.skill} value={m.skill}>
              {m.skill}
              {m.foundIn.length ? ' · In resume' : ' · Missing'}
            </option>
          ))}
        </select>
      </label>
      {targets
        .filter((k) => !hidden.includes(k))
        .map((kind) => {
          const s = doc.sections.find((entry) => entry.kind === kind);
          const label = s ? sectionTitle(s) : DEFAULT_SECTION_TITLES[kind];
          const full = !s && doc.sections.length >= 30;
          return (
            <div key={kind} className="rounded-control border border-line-subtle p-3 text-sm">
              <p className="font-semibold wrap-anywhere">{label}</p>
              <p className="mt-1 text-ink-muted">{ideas[kind]}</p>
              {full && <p>Remove a section to make room.</p>}
              <div className="mt-1 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  isDisabled={full}
                  aria-label={(s ? 'Go to section ' : 'Add section ') + label}
                  onPress={() => onGo(kind)}
                >
                  {s ? 'Go to section' : 'Add section'}
                </Button>
                <Button
                  variant="ghost"
                  aria-label={'Dismiss ' + label + ' tip'}
                  onPress={() => setHidden([...hidden, kind])}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
      {hidden.length > 0 && (
        <Button variant="ghost" onPress={() => setHidden([])}>
          Restore writing tips
        </Button>
      )}
    </div>
  );
}
