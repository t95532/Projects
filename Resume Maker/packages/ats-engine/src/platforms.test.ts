// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatBytes, platformFit, PLATFORMS } from './platforms.ts';

const byId = (id: string) => {
  const p = PLATFORMS.find((x) => x.id === id);
  if (!p) throw new Error(`no platform ${id}`);
  return p;
};
const sourcesLog = readFileSync(new URL('../../../docs/ATS_PLATFORM_SOURCES.md', import.meta.url), 'utf8');

describe('ATS platform notes', () => {
  it('every verified platform cites vendor sources that are recorded in the research log', () => {
    const problems: string[] = [];
    for (const p of PLATFORMS.filter((x) => x.verified)) {
      if (p.sources.length === 0) problems.push(`${p.name}: no sources`);
      if (p.facts.length === 0) problems.push(`${p.name}: no facts`);
      for (const s of p.sources) {
        if (!s.url.startsWith('https://')) problems.push(`${p.name}: not https: ${s.url}`);
        if (!sourcesLog.includes(s.url)) problems.push(`${p.name}: ${s.url} missing from ATS_PLATFORM_SOURCES.md`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('unverified platforms carry no facts, formats or limits (nothing is guessed)', () => {
    const unverified = PLATFORMS.filter((x) => !x.verified);
    expect(unverified.map((p) => p.name)).toEqual(expect.arrayContaining(['iCIMS', 'Workday']));
    for (const p of unverified) {
      expect(p).toMatchObject({ facts: [], sources: [] });
      expect(p.accepts).toBeUndefined();
      expect(p.sizeLimit).toBeUndefined();
      expect(sourcesLog).toMatch(new RegExp(`\\| ${p.name} \\| \\*\\*Not verified`));
    }
  });

  it('ids are unique', () => {
    expect(new Set(PLATFORMS.map((p) => p.id)).size).toBe(PLATFORMS.length);
  });

  it('checks a file against the documented format and size', () => {
    expect(platformFit(byId('greenhouse'), 'pdf', 300 * 1024)).toMatchObject({ status: 'ok' });
    expect(platformFit(byId('greenhouse'), 'pdf', 3 * 1024 * 1024)).toMatchObject({
      status: 'risk',
      message: expect.stringContaining('2.5 MB'),
    });
    expect(platformFit(byId('workable'), 'docx', 6 * 1024 * 1024).status).toBe('risk');
    expect(platformFit(byId('lever'), 'docx', 9 * 1024 * 1024)).toEqual({ status: 'ok', message: 'DOCX is accepted.' });
    expect(platformFit(byId('taleo'), 'pdf', 1000).status).toBe('unknown');
    expect(platformFit(byId('workday'), 'pdf', 1000)).toMatchObject({
      status: 'unknown',
      message: expect.stringContaining('No vendor documentation'),
    });
  });

  it('formats sizes readably', () => {
    expect(formatBytes(512)).toBe('512 bytes');
    expect(formatBytes(150 * 1024)).toBe('150 KB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
  });
});
