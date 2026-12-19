/** Remove the legacy first-visit flag when a user clears their data. */
export const INTRO_SEEN_KEY = 'applymate.introSeen';

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function clearIntroSeen(): void {
  try {
    storage()?.removeItem(INTRO_SEEN_KEY);
  } catch {
    // storage blocked
  }
}
