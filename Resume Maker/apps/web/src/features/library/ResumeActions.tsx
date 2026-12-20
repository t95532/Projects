import { sampleResume } from './Starters.ts';
import { createResume, createResumeFromProfile, type Profile, type ResumeDocument } from '@applymate/resume-schema';
import { ImportResume } from '../import/ImportResume.tsx';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { requestPersistenceOnce, useStoreControl } from '../../app/StoreProvider.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import type { LocalStore } from '../../repositories/local/store.ts';
import { ResumeTitleDialog } from './ResumeTitleDialog.tsx';

export function ResumeActions() {
  const { state, ensureOpen, acquire } = useStoreControl();
  const store = state.status === 'ready' ? state.store : undefined;

  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const profile = useProfile(store);
  const create = async ({
    title,
    targetRole,
    fromProfile,
    templateId,
    starter,
  }: {
    title: string;
    targetRole: string;
    fromProfile: boolean;
    templateId: string;
    starter: string;
  }) => {
    if (!store) throw new Error('Storage is unavailable. Reopen My resumes.');
    const source =
      starter !== 'blank'
        ? await sampleResume(starter, title)
        : fromProfile && profile
          ? createResumeFromProfile(profile, { title })
          : createResume({ title });
    const doc = { ...source, templateId, ...(targetRole ? { targetRole } : {}) };
    await store.resumes.create(doc);
    notify({ tone: 'success', title: `Created “${title}”` });
    void requestPersistenceOnce(store);
    void navigate(`/resumes/${doc.id}`);
  };

  const createFromImport = async (doc: ResumeDocument) => {
    const destination = await acquire();
    await destination.resumes.create(doc);
    notify({
      tone: 'success',
      title: `Imported “${doc.title}”`,
      description: 'Check each section: job titles, employers and dates may need fixing.',
    });
    void requestPersistenceOnce(destination);
    void navigate(`/resumes/${doc.id}`);
  };

  if (state.status === 'erased' || state.status === 'newer-version' || state.status === 'unavailable') {
    return <output>Open My resumes to review your storage options.</output>;
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        isPending={open && state.status === 'loading'}
        onPress={() => {
          ensureOpen();
          setOpen(true);
        }}
      >
        Create resume
      </Button>
      <ImportResume onCreate={createFromImport} />
      <ResumeTitleDialog
        isOpen={open && !!store}
        onOpenChange={setOpen}
        heading="Create a resume"
        submitLabel="Create resume"
        initialTitle="My resume"
        withTargetRole
        withProfileOption={profile !== undefined}
        onSubmit={create}
      />
    </div>
  );
}
/** The master profile, if one exists (kept current across tabs). Unreadable profiles count as none. */
function useProfile(store: LocalStore | undefined): Profile | undefined {
  const [profile, setProfile] = useState<Profile | undefined>(undefined);
  useEffect(() => {
    if (!store) return;
    let cancelled = false;
    const load = () => {
      store.profiles.get().then(
        (p) => {
          if (!cancelled) setProfile(p);
        },
        () => {
          if (!cancelled) setProfile(undefined);
        },
      );
    };
    load();
    const unsubscribe = store.bus.subscribe((e) => {
      if (e.type === 'cleared' || (e.type !== 'erased' && e.table === 'profiles')) load();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [store]);
  return profile;
}
