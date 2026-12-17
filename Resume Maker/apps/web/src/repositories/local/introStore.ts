/**
 * Whether this browser has already seen the first-visit intro (features/intro). One flag in localStorage, kept on
 * this device only; removed by "Delete everything", so the intro shows again like on a first visit.
 *
 * Where storage is blocked the state is unknown: the intro is then not opened by itself (it would come back on
 * every visit), but can still be played from the home page.
 */
export const INTRO_SEEN_KEY = 'applymate.introSeen';

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** True once the intro was closed in this browser; undefined when storage cannot be read. */
export function introSeen(): boolean | undefined {
  try {
    const s = storage();
    return s ? s.getItem(INTRO_SEEN_KEY) === '1' : undefined;
  } catch {
    return undefined;
  }
}

export function markIntroSeen(): void {
  try {
    storage()?.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // storage blocked or full: the intro may show again next time, nothing worse
  }
}

export function clearIntroSeen(): void {
  try {
    storage()?.removeItem(INTRO_SEEN_KEY);
  } catch {
    // storage blocked
  }
}
