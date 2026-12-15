import { APP_NAME } from '@applymate/resume-schema/brand';
import { Button, ButtonLink } from '../components/ui/Button.tsx';
import { Notice } from '../components/ui/Notice.tsx';
import { Spinner } from '../components/ui/Spinner.tsx';
import { useStoreControl, type StoreState } from './StoreProvider.tsx';

export function Loading({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex items-center gap-2 text-ink-muted">
      <Spinner label={label} size="sm" /> {label}…
    </div>
  );
}

/** What pages show while storage is not ready. */
export function StorageNotice({ state }: { state: Exclude<StoreState, { status: 'ready' }> }) {
  const { reset } = useStoreControl();
  switch (state.status) {
    case 'idle':
    case 'loading':
      return <Loading label="Opening your saved data" />;
    case 'unavailable':
      return (
        <Notice tone="danger" title="Your resumes can’t be opened in this browser">
          {state.message} This can happen in some private-browsing modes or when site data is blocked. Try a normal
          browser window, or allow this site to store data.
        </Notice>
      );
    case 'newer-version':
      return (
        <Notice tone="warning" title={`A newer version of ${APP_NAME} saved your data`}>
          {state.message} Your data has not been changed.
        </Notice>
      );
    case 'erased':
      return (
        <div className="flex flex-col items-start gap-4">
          <Notice tone="info" title={`All ${APP_NAME} data was deleted`}>
            Everything was deleted from this browser, in this tab or another one.
          </Notice>
          <Button onPress={reset}>Start again</Button>
        </div>
      );
  }
}

/** Persistent warning shown on every page while running in temporary (in-memory) mode. `width` is the
 * shell's container width, so the banner lines up with the header on every page. */
export function TemporaryModeBanner({ width = 'max-w-5xl' }: { width?: string }) {
  const { state } = useStoreControl();
  if (state.status !== 'ready' || !state.store.temporary) return null;
  return (
    <div className="border-b border-warning bg-warning-subtle">
      <div className={`mx-auto flex w-full ${width} flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6`}>
        <p className="text-sm text-ink">
          <span className="font-semibold">
            <span aria-hidden="true">! </span>
            <span className="sr-only">Warning: </span>
            Temporary mode.
          </span>{' '}
          This browser isn’t letting {APP_NAME} save data, so your changes will be lost when you close this tab.
          Download a backup to keep them.
        </p>
        <ButtonLink variant="secondary" href="/privacy#your-data">
          Download a backup
        </ButtonLink>
      </div>
    </div>
  );
}
