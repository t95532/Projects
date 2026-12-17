import { describe, expect, it } from 'vitest';
import { APP_PAGE, CACHE_PREFIX, filesToStore, outdatedCaches, storedFileFor } from './offlineRules.ts';

const SCOPE = 'https://example.github.io/Projects/';
const STORED = new Set([APP_PAGE, 'assets/index-abc.js', 'assets/Carlito-Regular-x.ttf', 'licenses/fonts.txt']);
const get = (url: string, mode = 'cors') => ({ url, method: 'GET', mode });

describe('filesToStore', () => {
  it('keeps the built files, sorted, without source maps, the service worker or hosting files; the page as the app address', () => {
    expect(
      filesToStore([
        'sw.js',
        '_headers',
        '_redirects',
        'index.html',
        'assets\\b.js',
        'assets/b.js.map',
        'assets/a.css',
      ]),
    ).toEqual([APP_PAGE, 'assets/a.css', 'assets/b.js']);
  });

  it('leaves the intro video to the network', () => {
    expect(filesToStore(['index.html', 'intro/intro.webm', 'intro\\intro.mp4', 'licenses/fonts.txt'])).toEqual([
      APP_PAGE,
      'licenses/fonts.txt',
    ]);
  });
});

describe('storedFileFor', () => {
  it('answers the app’s own stored files', () => {
    expect(storedFileFor(get(`${SCOPE}assets/index-abc.js`), SCOPE, STORED)).toBe('assets/index-abc.js');
    expect(storedFileFor(get(`${SCOPE}assets/Carlito-Regular-x.ttf`), SCOPE, STORED)).toBe(
      'assets/Carlito-Regular-x.ttf',
    );
  });

  it('opens the app page, stored under the app address, for any app address visited directly', () => {
    expect(storedFileFor(get(`${SCOPE}resumes`, 'navigate'), SCOPE, STORED)).toBe(APP_PAGE);
    expect(storedFileFor(get(`${SCOPE}edit/123?tab=design`, 'navigate'), SCOPE, STORED)).toBe(APP_PAGE);
    expect(storedFileFor(get(SCOPE, 'navigate'), SCOPE, STORED)).toBe(APP_PAGE);
    expect(storedFileFor(get(`${SCOPE}index.html`, 'navigate'), SCOPE, STORED)).toBe(APP_PAGE);
  });

  it('serves a stored file even when navigated to directly', () => {
    expect(storedFileFor(get(`${SCOPE}licenses/fonts.txt`, 'navigate'), SCOPE, STORED)).toBe('licenses/fonts.txt');
  });

  it('leaves everything else to the network', () => {
    // Another website, another path on the same host, a file not in this version, and anything but GET.
    expect(storedFileFor(get('https://careers.microsoft.com/', 'navigate'), SCOPE, STORED)).toBeUndefined();
    expect(storedFileFor(get('https://example.github.io/Other/', 'navigate'), SCOPE, STORED)).toBeUndefined();
    expect(storedFileFor(get(`${SCOPE}assets/index-old.js`), SCOPE, STORED)).toBeUndefined();
    expect(storedFileFor({ url: `${SCOPE}index.html`, method: 'POST', mode: 'cors' }, SCOPE, STORED)).toBeUndefined();
  });

  it('decodes encoded file names', () => {
    expect(storedFileFor(get(`${SCOPE}licenses/fonts%2Etxt`), SCOPE, STORED)).toBe('licenses/fonts.txt');
  });
});

describe('outdatedCaches', () => {
  it('lists only earlier versions of the app’s own cache', () => {
    const current = `${CACHE_PREFIX}new`;
    expect(outdatedCaches([`${CACHE_PREFIX}old`, current, 'someone-else'], current)).toEqual([`${CACHE_PREFIX}old`]);
  });
});
