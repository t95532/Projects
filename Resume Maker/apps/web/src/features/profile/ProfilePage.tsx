/** "My profile": the master profile (P1, TD-014), edited with the resume editor. Created on first save. */
import type { ResumeDocument } from '@applymate/resume-schema';
import { useEffect, useMemo, useState } from 'react';
import { Loading, StorageNotice } from '../../app/StorageNotice.tsx';
import { useStoreState } from '../../app/StoreProvider.tsx';
import { Page } from '../../components/Page.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import type { LocalStore } from '../../repositories/local/store.ts';
import { Editor } from '../editor/EditorPage.tsx';
import { newProfileDoc, profileEditorRepository, PROFILE_TITLE } from './profileDocument.ts';

export function ProfilePage() {
  const storeState = useStoreState();
  if (storeState.status === 'ready') return <ProfileLoader store={storeState.store} />;
  return (
    <Page title={PROFILE_TITLE}>
      <StorageNotice state={storeState} />
    </Page>
  );
}

type LoadState =
  { status: 'loading' } | { status: 'ready'; doc: ResumeDocument } | { status: 'failed'; message: string };

function ProfileLoader({ store }: { store: LocalStore }) {
  const repo = useMemo(() => profileEditorRepository(store), [store]);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    repo.get('').then(
      (doc) => {
        if (!cancelled) setState({ status: 'ready', doc: doc ?? newProfileDoc() });
      },
      (e: unknown) => {
        if (!cancelled) setState({ status: 'failed', message: e instanceof Error ? e.message : 'Please try again.' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repo]);

  if (state.status === 'ready') return <Editor store={store} repo={repo} initial={state.doc} variant="profile" />;
  return (
    <Page title={PROFILE_TITLE}>
      {state.status === 'loading' ? <Loading label="Loading your profile" /> : null}
      {state.status === 'failed' ? (
        <Notice tone="danger" title="Your profile could not be loaded">
          {state.message}
        </Notice>
      ) : null}
    </Page>
  );
}
