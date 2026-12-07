import { describe, expect, it } from 'vitest';
import { isOwnScriptUrl } from './trustedTypes.ts';

const ORIGIN = 'https://applymate.example';

describe('isOwnScriptUrl (Trusted Types default policy)', () => {
  it("approves the app's own worker files, at the root and under a sub-address", () => {
    expect(isOwnScriptUrl('/assets/renderWorker-DlNIt-az.js', ORIGIN, '/')).toBe(true);
    expect(isOwnScriptUrl(`${ORIGIN}/assets/pdf.worker.min-CIqJB0yW.mjs`, ORIGIN, '/')).toBe(true);
    expect(isOwnScriptUrl('/Projects/assets/backupWorker-CoDpOZ3G.js', ORIGIN, '/Projects/')).toBe(true);
  });

  it('refuses other sites, other paths, other file types and unusual schemes', () => {
    expect(isOwnScriptUrl('https://evil.example/assets/x.js', ORIGIN, '/')).toBe(false);
    expect(isOwnScriptUrl('//evil.example/x.js', ORIGIN, '/')).toBe(false);
    expect(isOwnScriptUrl('/other/assets/x.js', ORIGIN, '/Projects/')).toBe(false);
    expect(isOwnScriptUrl('/assets/x.json', ORIGIN, '/')).toBe(false);
    expect(isOwnScriptUrl('data:text/javascript,alert(1)', ORIGIN, '/')).toBe(false);
    expect(isOwnScriptUrl('blob:https://applymate.example/123', ORIGIN, '/')).toBe(false);
    expect(isOwnScriptUrl('javascript:alert(1)', ORIGIN, '/')).toBe(false);
  });
});
