/**
 * After client-side navigation AppShell focuses the new page's h1. A page that first shows a loading
 * state and then its content replaces that h1, and removing the focused element drops focus to <body>.
 * For a short window after navigation, a newly mounted page heading takes focus back in that case.
 */
const WINDOW_MS = 3000;
let pendingUntil = 0;

/** Called by AppShell when it moves focus to a route heading. */
export function markRouteFocus(now = Date.now()): void {
  pendingUntil = now + WINDOW_MS;
}

/** True when a just-mounted route heading should take focus: soon after navigation, and focus was lost. */
export function shouldRestoreRouteFocus(now = Date.now()): boolean {
  if (now >= pendingUntil) return false;
  const active = document.activeElement;
  return active === null || active === document.body;
}
