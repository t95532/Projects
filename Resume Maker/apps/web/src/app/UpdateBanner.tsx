import { useSyncExternalStore } from 'react';
import { APP_NAME } from '@applymate/resume-schema/brand';
import { Button } from '../components/ui/Button.tsx';
import { applyUpdate, subscribeToUpdates, updateReady } from '../offline/updates.ts';

/**
 * "A new version is ready" after a deployment (offline/updates.ts). A status message, not an alert: it must not
 * interrupt someone typing. Your work is already saved as you type, so reloading keeps it.
 */
export function UpdateBanner({ width = 'max-w-5xl' }: { width?: string }) {
  const ready = useSyncExternalStore(subscribeToUpdates, updateReady, () => false);
  return (
    <output className="block">
      {ready ? (
        <div className="border-b border-info bg-info-subtle">
          <div
            className={`mx-auto flex w-full ${width} flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6`}
          >
            <p className="text-sm text-ink">
              <span className="font-semibold">A new version of {APP_NAME} is ready.</span> Reload to use it. Your work
              is saved.
            </p>
            <Button variant="secondary" onPress={applyUpdate}>
              Reload
            </Button>
          </div>
        </div>
      ) : null}
    </output>
  );
}
