/**
 * Trusted Types (SECURITY.md §3): the production policy requires every script URL and HTML string passed to a
 * dangerous browser API to be vetted. The app's only such use is starting its own workers (render, import, backup,
 * and pdf.js's worker). This default policy approves a script URL only if it is one of the app's own JavaScript
 * files (same origin, under the app's address); anything else is refused. No HTML or script strings are ever
 * approved (the policy has no createHTML or createScript), so any future innerHTML-style code fails loudly.
 *
 * Must run before anything starts a worker: called first in main.tsx (workers are only started later, on use).
 * Browsers without Trusted Types ignore it.
 */
type ScriptUrlPolicyFactory = {
  createPolicy(name: string, rules: { createScriptURL(input: string): string | null }): unknown;
};

export function isOwnScriptUrl(input: string, origin: string, base: string): boolean {
  let url: URL;
  try {
    url = new URL(input, origin);
  } catch {
    return false;
  }
  return url.origin === origin && url.pathname.startsWith(base) && /\.m?js$/.test(url.pathname);
}

function isPolicyFactory(value: unknown): value is ScriptUrlPolicyFactory {
  return typeof value === 'object' && value !== null && typeof Reflect.get(value, 'createPolicy') === 'function';
}

export function installTrustedTypesPolicy(): void {
  const factory: unknown = Reflect.get(globalThis, 'trustedTypes');
  if (!isPolicyFactory(factory)) return;
  const base = import.meta.env.BASE_URL;
  factory.createPolicy('default', {
    createScriptURL: (input) => (isOwnScriptUrl(input, location.origin, base) ? input : null),
  });
}
