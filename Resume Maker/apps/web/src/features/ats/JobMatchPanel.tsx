/**
 * "Job match" (Phase 6 M2): paste a job ad, see which of its skills the resume shows and which are missing.
 * Deterministic (packages/ats-engine/src/jobDescription.ts); runs on this device; the ad is not stored.
 * Never suggests claiming a skill: missing skills come with "only if you have it" advice.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { analyzeJobDescription, type SkillMatch } from '@applymate/ats-engine';
import type { ResumeDocument } from '@applymate/resume-schema';
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { Notice } from '../../components/ui/Notice.tsx';
import { TextField } from '../../components/ui/TextField.tsx';

const IMPORTANCE_LABEL: Record<SkillMatch['importance'], string> = {
  required: 'Required',
  preferred: 'Nice to have',
  mentioned: 'Mentioned',
};
const MAX_AD_CHARS = 20_000;
/** Requirement lines shown under "Check these yourself"; the rest are counted. */
const MAX_UNCHECKED_SHOWN = 25;

/** The ad is "mostly outside the list" when fewer than half of at least 3 requirement lines name a listed skill. */
const mostlyOutsideList = (c: { lines: number; recognised: number }) => c.lines >= 3 && c.recognised * 2 < c.lines;

function SkillList({ items, found }: { items: SkillMatch[]; found: boolean }) {
  if (items.length === 0) return <p className="text-sm text-ink-muted">None.</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((s) => (
        <li key={s.skill} className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span aria-hidden="true" className={found ? 'font-bold text-success' : 'font-bold text-warning'}>
            {found ? '✓' : '○'}
          </span>
          <span className="font-medium text-ink">{s.skill}</span>
          <span className="text-ink-muted">
            {IMPORTANCE_LABEL[s.importance]}
            {s.mentions > 1 ? `, mentioned ${s.mentions} times` : ''}
            {found ? ` · in ${s.foundIn.join(', ')}` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function JobMatchPanel({ doc }: { doc: ResumeDocument }) {
  const ids = useId();
  const [ad, setAd] = useState('');
  // Analysis runs on every keystroke in the ad; deferring keeps typing smooth on slower devices.
  const deferredAd = useDeferredValue(ad);
  const analysis = useMemo(() => analyzeJobDescription(deferredAd, doc), [deferredAd, doc]);
  const found = analysis.skills.filter((s) => s.foundIn.length > 0);
  const missing = analysis.skills.filter((s) => s.foundIn.length === 0);
  const { coverage } = analysis;
  const unchecked = coverage.unrecognised;

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label="Job ad"
        description="Paste the job description. It stays on this device and is not saved."
        multiline
        rows={6}
        value={ad}
        maxLength={MAX_AD_CHARS}
        onChange={(v) => setAd(v.slice(0, MAX_AD_CHARS))}
      />
      {deferredAd.trim() === '' ? null : (
        <section aria-labelledby={`${ids}-res`} className="flex flex-col gap-4">
          <h3 id={`${ids}-res`} className="font-semibold text-ink">
            {analysis.skills.length === 0
              ? `No skills from ${APP_NAME}’s list were found in this ad`
              : `${found.length} of ${analysis.skills.length} skills in the ad are shown in your resume`}
          </h3>
          {mostlyOutsideList(coverage) ? (
            <Notice tone="warning" title={`Most of this ad is outside ${APP_NAME}’s skills list`}>
              Skills were recognised in only {coverage.recognised} of {coverage.lines} requirement lines, so the lists
              below say little about how well you fit. Compare the lines under “Check these yourself” with your resume.
            </Notice>
          ) : null}
          {analysis.experienceRequirements.length > 0 ? (
            <p className="text-sm text-ink">
              <span className="font-semibold">Experience asked for: </span>
              {analysis.experienceRequirements.join('; ')}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-semibold text-ink">In your resume</h4>
              <SkillList items={found} found />
            </div>
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-semibold text-ink">Not found in your resume</h4>
              <SkillList items={missing} found={false} />
              {missing.length > 0 ? (
                <p className="text-sm text-ink-muted">
                  Only add a skill you really have, and show it where you used it (a job, project or course), not only
                  in the skills list. Never add skills you don’t have: interviews will test them.
                </p>
              ) : null}
            </div>
          </div>
          {unchecked.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-semibold text-ink">Check these yourself</h4>
              <p className="text-sm text-ink-muted">
                {unchecked.length === 1
                  ? `This requirement in the ad names no skill on ${APP_NAME}’s list, so it was not checked:`
                  : `These ${unchecked.length} requirements in the ad name no skill on ${APP_NAME}’s list, so they were not checked:`}
              </p>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-ink">
                {unchecked.slice(0, MAX_UNCHECKED_SHOWN).map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              {unchecked.length > MAX_UNCHECKED_SHOWN ? (
                <p className="text-sm text-ink-muted">and {unchecked.length - MAX_UNCHECKED_SHOWN} more in the ad.</p>
              ) : null}
            </div>
          ) : null}
          <p className="text-xs text-ink-muted">
            Matching uses a fixed list of common skills and their alternative names, so some requirements in the ad may
            not be recognised. Read the ad yourself too.
          </p>
        </section>
      )}
    </div>
  );
}
