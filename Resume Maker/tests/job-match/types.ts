/**
 * Job match accuracy corpus (Phase 9 milestone 3): job ads for invented employers, each with an answer key written
 * by hand from the ad alone: every skill, tool, certificate or ability the ad asks for, with the importance the ad
 * gives it. The key is the ad's meaning, not what ApplyMate's skills list happens to contain, so a requirement the
 * list does not cover counts as "not recognised".
 */
import type { Importance } from '@applymate/ats-engine';

export type ExpectedSkill = {
  /** The skill's name in ApplyMate's list; alternatives when the list may reasonably use another name. */
  skill: string | readonly string[];
  importance: Importance;
};

export type AdCase = {
  id: string;
  /** Field of work, for the per-field table. */
  field: string;
  ad: string;
  expect: readonly ExpectedSkill[];
  /** Experience requirements as the ad writes them (each must be found, as written or inside a longer phrase). */
  experience: readonly string[];
  /** Skills that may be reported without counting as a false find (named in the ad, but not a requirement). */
  ok?: readonly string[];
};

const r = (skill: ExpectedSkill['skill']): ExpectedSkill => ({ skill, importance: 'required' });
const p = (skill: ExpectedSkill['skill']): ExpectedSkill => ({ skill, importance: 'preferred' });
const m = (skill: ExpectedSkill['skill']): ExpectedSkill => ({ skill, importance: 'mentioned' });
export const key = { r, p, m };
