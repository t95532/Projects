/**
 * Connects content checks (packages/resume-schema/src/checks.ts) to editor fields. A check's `path`
 * doubles as the field's key, and the field's DOM id is derived from it, so a check can point at the
 * exact input.
 */
import { checkResume, type CheckIssue, type ResumeDocument } from '@applymate/resume-schema';
import { sectionTitle } from './docOps.ts';

export type IssueIndex = ReadonlyMap<string, readonly CheckIssue[]>;

export const pathKey = (path: readonly string[]): string => path.join('.');

/** DOM id for the field (or field group) at `path`. Ids are UUIDs or schema keys: safe in an id. */
export const fieldDomId = (path: readonly string[]): string => `f-${path.join('-')}`;

/** Where a "no contact details" issue (path ['basics']) is shown and focused. */
export const NO_CONTACT_FIELD = ['basics', 'email'] as const;

/** The field key that displays `issue` (whole-object issues are attached to a representative field). */
export const displayKey = (issue: CheckIssue): string =>
  issue.code === 'no-contact' ? pathKey(NO_CONTACT_FIELD) : pathKey(issue.path);

export function indexIssues(issues: readonly CheckIssue[]): IssueIndex {
  const map = new Map<string, CheckIssue[]>();
  for (const issue of issues) {
    const k = displayKey(issue);
    map.set(k, [...(map.get(k) ?? []), issue]);
  }
  return map;
}

const signature = (issues: readonly CheckIssue[]) => issues.map((i) => `${i.code}|${pathKey(i.path)}`).join('\n');

/**
 * Runs the checks, returning the previous result object when nothing changed. Most keystrokes do not
 * change the issues, so keeping the same object lets unchanged sections skip re-rendering.
 */
export function createIssueTracker() {
  let last: { sig: string; issues: CheckIssue[]; index: IssueIndex } | undefined;
  return (doc: ResumeDocument) => {
    const issues = checkResume(doc);
    const sig = signature(issues);
    if (last?.sig !== sig) last = { sig, issues, index: indexIssues(issues) };
    return last;
  };
}

/** Human-readable location of an issue, e.g. "Work Experience › Analyst at Acme". */
export function describeLocation(doc: ResumeDocument, path: readonly string[]): string {
  if (path[0] === 'basics') return 'Personal details';
  if (path[0] !== 'sections') return 'Resume';
  const section = doc.sections.find((s) => s.id === path[1]);
  if (!section) return 'Resume';
  const title = sectionTitle(section);
  if (path[2] !== 'items' || !('items' in section)) return title;
  const index = section.items.findIndex((i) => i.id === path[3]);
  return index < 0 ? title : `${title} › entry ${index + 1}`;
}
