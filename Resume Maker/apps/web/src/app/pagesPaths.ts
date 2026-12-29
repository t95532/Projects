export const STATIC_ROUTES = ['resumes', 'profile', 'jobs', 'privacy', 'help'] as const;

// Restore the router's canonical path after a GitHub Pages directory redirect.
// Do not touch the base, editor URLs, or the root-hosted deployment.
export function pagesPath(url: URL, base: string): string | undefined {
  if (base !== '/Projects/' || !STATIC_ROUTES.some((route) => url.pathname === base + route + '/')) return;
  return url.pathname.slice(0, -1) + url.search + url.hash;
}
