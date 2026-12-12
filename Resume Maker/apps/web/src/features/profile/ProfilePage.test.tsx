import { createResumeFromProfile, type Profile } from '@applymate/resume-schema';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoreProvider } from '../../app/StoreProvider.tsx';
import { toastQueue, ToastRegion } from '../../components/ui/Toast.tsx';
import { openLocalStore, type LocalStore } from '../../repositories/local/store.ts';
import { LibraryPage } from '../library/LibraryPage.tsx';
import { docToProfile, newProfileDoc, profileToDoc } from './profileDocument.ts';
import { ProfilePage } from './ProfilePage.tsx';

let seq = 0;
let factory: IDBFactory;
let dbName: string;
let channel: string;
let tab: LocalStore;

const opener = () => openLocalStore({ name: dbName, channelName: channel, deps: { indexedDB: factory, IDBKeyRange } });
// Budget for a save to finish on a slow, busy machine (Phase 9 M4: 4 s failed once on battery while other test
// files ran). It is a time limit for slow machines, not a speed check: speed is measured in performance tests.
const SAVE_WAIT = { timeout: 15_000 };

function EditorStub() {
  const { id } = useParams();
  return <p>Editor for {id}</p>;
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/profile', element: <ProfilePage /> },
      { path: '/resumes', element: <LibraryPage /> },
      { path: '/resumes/:id', element: <EditorStub /> },
    ],
    { initialEntries: [path] },
  );
  return render(
    <StoreProvider open={opener}>
      <RouterProvider router={router} />
      <ToastRegion />
    </StoreProvider>,
  );
}

function profileWith(name: string): Profile {
  const doc = newProfileDoc();
  return { ...docToProfile(doc), basics: { ...doc.basics, fullName: name, email: 'asha@example.com' }, revision: 1 };
}

beforeEach(async () => {
  factory = new IDBFactory();
  dbName = `profile-${++seq}`;
  channel = `profile-chan-${seq}`;
  const r = await opener();
  if (r.status !== 'ok') throw new Error('open failed');
  tab = r.store;
});
afterEach(() => {
  cleanup();
  tab.close();
  for (const t of toastQueue.visibleToasts) toastQueue.close(t.key);
  for (const n of document.querySelectorAll('[role="log"] > [role="img"]')) n.remove();
});

describe('profile document adapter', () => {
  it('round-trips a profile through the editor document unchanged', () => {
    const p = profileWith('Asha Rao');
    expect(docToProfile(profileToDoc(p))).toEqual(p);
  });

  it('a new resume copies the profile with fresh ids and records its source', () => {
    const p = profileWith('Asha Rao');
    const r = createResumeFromProfile(p, { title: 'Data Analyst' });
    expect(r.basics.fullName).toBe('Asha Rao');
    expect(r.sourceProfileId).toBe(p.id);
    expect(r.sections.map((s) => s.kind)).toEqual(p.sections.map((s) => s.kind));
    expect(r.sections.map((s) => s.id)).not.toEqual(p.sections.map((s) => s.id));
    expect(r.revision).toBe(1);
  });
});

describe('My profile page', () => {
  it('starts empty, is created on the first save, and has no axe violations', async () => {
    const { container } = renderAt('/profile');
    expect(await screen.findByRole('heading', { level: 1, name: 'My profile' })).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Resume name' })).toBeNull(); // no resume-only fields
    expect(screen.queryByRole('region', { name: 'Work Experience' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add section' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: /Headline/ })).toBeNull();
    await userEvent.type(await screen.findByRole('textbox', { name: /Full name/ }), 'Asha Rao');
    await waitFor(() => expect(screen.getByTestId('save-status').textContent).toMatch(/^Saved/), SAVE_WAIT);
    expect((await tab.profiles.get())?.basics.fullName).toBe('Asha Rao');
    expect(await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).toMatchObject({
      violations: [],
    });
  });

  it('loads an existing profile', async () => {
    await tab.profiles.save(profileWith('Ravi Kumar'), 0);
    renderAt('/profile');
    expect(await screen.findByRole('textbox', { name: /Full name/ })).toHaveProperty('value', 'Ravi Kumar');
  });
});

const OPTION = 'Copy my details from My profile';

/** Opens the library's Create dialog; returns it with the profile option (if shown). */
async function openCreate() {
  renderAt('/resumes');
  await userEvent.click(await screen.findByRole('button', { name: 'Create resume' }));
  const dialog = await screen.findByRole('dialog', { name: 'Create a resume' });
  return { dialog, option: within(dialog).queryByRole('checkbox', { name: OPTION }) };
}

/** Names and creates the resume; returns the stored document. */
async function finishCreate(dialog: HTMLElement, name: string) {
  const field = within(dialog).getByRole('textbox', { name: /Resume name/ });
  await userEvent.clear(field);
  await userEvent.type(field, name);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Create resume' }));
  const shown = await screen.findByText(/^Editor for /);
  const doc = await tab.resumes.get(shown.textContent?.replace('Editor for ', '') ?? '');
  if (!doc) throw new Error('resume not created');
  return doc;
}

describe('creating a resume from the profile', () => {
  it('copies the profile into the new resume by default; later profile edits do not change it', async () => {
    const saved = await tab.profiles.save(profileWith('Asha Rao'), 0);
    const { dialog, option } = await openCreate();
    expect(option).toHaveProperty('checked', true);
    const doc = await finishCreate(dialog, 'From profile');
    expect(doc.basics.fullName).toBe('Asha Rao');
    expect(doc.basics.email).toBe('asha@example.com');
    expect(doc.sourceProfileId).toBe(saved.id);

    await tab.profiles.save({ ...saved, basics: { ...saved.basics, fullName: 'Changed later' } }, saved.revision);
    expect((await tab.resumes.get(doc.id))?.basics.fullName).toBe('Asha Rao');
  });

  it('can start blank even when a profile exists', async () => {
    await tab.profiles.save(profileWith('Asha Rao'), 0);
    const { dialog } = await openCreate();
    await userEvent.click(within(dialog).getByText(OPTION));
    const doc = await finishCreate(dialog, 'Blank');
    expect(doc.basics.fullName).toBe('');
    expect(doc.sourceProfileId).toBeUndefined();
  });

  it('does not offer the option without a profile', async () => {
    const { dialog, option } = await openCreate();
    expect(option).toBeNull();
    const doc = await finishCreate(dialog, 'No profile yet');
    expect(doc.basics.fullName).toBe('');
  });
});
