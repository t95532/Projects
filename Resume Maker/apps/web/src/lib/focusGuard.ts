/**
 * Focus moves that run "a moment later" (after a frame, or once content has rendered) must never take someone out
 * of a field they have already moved into and started typing in: on a slow device the late move would land in the
 * middle of a word, and the rest of the letters went to the page heading (lost) or into another field.
 */
const TEXT_ENTRY =
  'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="file"], [type="range"], [type="color"]), textarea, select, [contenteditable=""], [contenteditable="true"]';

/** The element that has focus now, to pass to `movedIntoField` later. */
export function focusNow(): Element | null {
  return document.activeElement;
}

/** True when, since `before` was taken, the person has moved focus into a field (one that is still on the page). */
export function movedIntoField(before: Element | null): boolean {
  const now = document.activeElement;
  return now !== null && now !== before && now.isConnected && now.matches(TEXT_ENTRY);
}
