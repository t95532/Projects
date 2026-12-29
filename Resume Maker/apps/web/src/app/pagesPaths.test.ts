import { expect, it } from 'vitest';
import { pagesPath } from './pagesPaths.ts';

it.each(['resumes', 'profile', 'jobs', 'privacy', 'help'])(
  'keeps query and fragment on direct Pages visits to %s',
  (route) => {
    const path = '/Projects/' + route;
    const suffix = '?query=a%20b#your-data';
    expect(pagesPath(new URL('https://example.org' + path + '/' + suffix), '/Projects/')).toBe(path + suffix);
  },
);

it.each(['/Projects/', '/Projects/jobs', '/Projects/resumes/abcdef/', '/Projects/unknown/', '/jobs/'])(
  'leaves %s alone',
  (path) => {
    const url = new URL('https://example.org' + path);
    expect(pagesPath(url, '/Projects/')).toBeUndefined();
    expect(pagesPath(url, '/')).toBeUndefined();
  },
);
