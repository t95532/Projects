// @vitest-environment node
/**
 * Guards the two original templates' output across the Phase 4 template refactor: the theme-based
 * builders must produce exactly the layout these templates produced before (approved look, and the
 * output the document matrix verified). Covers every fixture and both custom and default accents.
 */
import { allFixtures, FIXTURE_NAMES } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { buildLayout } from './templates.ts';

describe.each(['ats-standard', 'professional-two-column'])('%s layout is unchanged', (templateId) => {
  it.each(FIXTURE_NAMES)('%s', (name) => {
    const doc = structuredClone(allFixtures[name]);
    expect(buildLayout(doc, templateId)).toMatchSnapshot('default accent and size');
    expect(
      buildLayout({ ...doc, settings: { ...doc.settings, accentColor: '#7A1F5C', fontScale: 1.1 } }, templateId),
    ).toMatchSnapshot('custom accent, 110% text');
  });
});
