/**
 * Anonymous visit counting on the Cloudflare Pages site (owner decision 2026-12-17, docs/SECURITY.md): Cloudflare
 * Web Analytics, which uses no cookies and does not identify visitors. It counts page views, pages, referrers,
 * countries, devices and load times; it never receives anything a person types, imports or downloads.
 *
 * Switched on only by the Cloudflare deploy job, through APPLYMATE_CF_ANALYTICS_TOKEN (the repository variable
 * CLOUDFLARE_ANALYTICS_TOKEN). Every other build, including the one every browser test uses and the GitHub Pages test
 * site, has no counting script and the strict policy. The token is public by design (it is visible in the page), so
 * it is a variable, not a secret.
 */
import { VISIT_COUNTING_SCRIPT_ORIGIN } from './securityHeaders.ts';

export const VISIT_COUNTING_ENV = 'APPLYMATE_CF_ANALYTICS_TOKEN';
export const VISIT_COUNTING_SCRIPT = `${VISIT_COUNTING_SCRIPT_ORIGIN}/beacon.min.js`;

/**
 * The Web Analytics token from the environment, or undefined when counting is off. Anything but letters, digits,
 * "-" and "_" fails the build: the token is written into the page.
 */
export function visitCountingToken(env: Readonly<Record<string, string | undefined>>): string | undefined {
  const token = env[VISIT_COUNTING_ENV]?.trim();
  if (!token) return undefined;
  if (!/^[\w-]{16,128}$/.test(token))
    throw new Error(`${VISIT_COUNTING_ENV} does not look like a Cloudflare Web Analytics token`);
  return token;
}

/** The script tag Cloudflare documents for manual setup; `spa` counts each app address the person opens. */
export function visitCountingTag(token: string) {
  return {
    tag: 'script',
    attrs: { defer: true, src: VISIT_COUNTING_SCRIPT, 'data-cf-beacon': JSON.stringify({ token, spa: true }) },
    injectTo: 'body' as const,
  };
}
