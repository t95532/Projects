import { createResume } from '@applymate/resume-schema';
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoreProvider } from '../../app/StoreProvider.tsx';
import { toastQueue, ToastRegion } from '../../components/ui/Toast.tsx';
import { NewerDataError, StorageUnavailableError } from '../../repositories/errors.ts';
import { deleteEverything } from '../../repositories/local/dataAdmin.ts';
import { openLocalStore, openTemporaryStore, type OpenResult } from '../../repositories/local/store.ts';
import { TemporaryModeBanner } from '../../app/StorageNotice.tsx';
import { LibraryPage } from './LibraryPage.tsx';

let seq = 0;
let factory: IDBFactory;
let name: string;
let channel: string;

const opener = () => openLocalStore({ name, channelName: channel, deps: { indexedDB: factory, IDBKeyRange } });

/** A second, independent connection — like another browser tab. */
async function otherTab() {
  const r = await opener();
  if (r.status !== 'ok') throw new Error('could not open second tab');
  return r.store;
}

/** Stand-in for the editor route: the library only needs to navigate there. */
function EditorStub() {
  const { id } = useParams();
  return <p>Editor for {id}</p>;
}

function renderLibrary(
  open: () => Promise<OpenResult> = opener,
  openTemporary: () => Promise<OpenResult> = openTemporaryStore,
) {
  const router = createMemoryRouter(
    [
      {
        path: '/resumes',
        element: (
          <>
            <TemporaryModeBanner />
            <LibraryPage />
          </>
        ),
      },
      { path: '/resumes/:id', element: <EditorStub /> },
    ],
    { initialEntries: ['/resumes'] },
  );
  return render(
    <StoreProvider open={open} openTemporary={openTemporary}>
      <RouterProvider router={router} />
      <ToastRegion />
    </StoreProvider>,
  );
}

async function axeViolations(container: Element) {
  const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return r.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`));
}

const resumeList = () => screen.findByRole('list', { name: 'Resumes' });
async function openDelete() {
  await userEvent.click(await screen.findByRole('button', { name: 'Actions for Backend Engineer' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete…' }));
  return screen.findByRole('alertdialog', { name: 'Delete this resume?' });
}
const titles = async () =>
  within(await resumeList())
    .getAllByRole('heading', { level: 2 })
    .map((h) => h.textContent);

beforeEach(() => {
  factory = new IDBFactory();
  name = `lib-${++seq}`;
  channel = `lib-chan-${seq}`;
});
afterEach(() => {
  cleanup();
  for (const t of toastQueue.visibleToasts) toastQueue.close(t.key);
  for (const n of document.querySelectorAll('[role="log"] > [role="img"]')) n.remove();
});

describe('empty library', () => {
  it('shows an empty state with a create action and no axe violations', async () => {
    const { container } = renderLibrary();
    expect(await screen.findByRole('heading', { name: 'No resumes yet' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create resume' })).toBeTruthy();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('create: requires a name, then creates the resume and opens it in the editor', async () => {
    renderLibrary();
    await userEvent.click(await screen.findByRole('button', { name: 'Create resume' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create a resume' });
    const nameField = within(dialog).getByRole('textbox', { name: /Resume name/ });
    expect(nameField).toHaveProperty('value', 'My resume');

    await userEvent.clear(nameField);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create resume' }));
    expect(await within(dialog).findByText('Enter a name for this resume.')).toBeTruthy();
    expect(document.activeElement).toBe(nameField);

    await userEvent.type(nameField, 'Data Analyst – Flipkart');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Target role/ }), 'Data Analyst');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create resume' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Created “Data Analyst – Flipkart”')).toBeTruthy();
    expect(await screen.findByText(/^Editor for [0-9a-f-]{36}$/)).toBeTruthy();

    // Stored with the target role, and listed when the library is opened again.
    cleanup();
    renderLibrary();
    expect(await titles()).toEqual(['Data Analyst – Flipkart']);
    expect(screen.getByText('Data Analyst')).toBeTruthy();
  });

  it('resume titles link to the editor', async () => {
    const tab = await otherTab();
    const doc = await tab.resumes.create(createResume({ title: 'Linked resume' }));
    tab.close();
    renderLibrary();
    const link = await screen.findByRole('link', { name: 'Linked resume' });
    await userEvent.click(link);
    expect(await screen.findByText(`Editor for ${doc.id}`)).toBeTruthy();
  });
});

describe('populated library', () => {
  beforeEach(async () => {
    const tab = await otherTab();
    await tab.resumes.create({ ...createResume({ title: 'Backend Engineer' }), updatedAt: '2026-01-01T00:00:00.000Z' });
    await tab.resumes.create(structuredClone(allFixtures.shortFresher));
    tab.close();
  });

  it('lists resumes with last-edited time and no axe violations', async () => {
    const { container } = renderLibrary();
    expect(await titles()).toHaveLength(2);
    expect(within(await resumeList()).getAllByText(/Last edited/)).toHaveLength(2);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('rename updates the title', async () => {
    renderLibrary();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Backend Engineer' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename…' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rename resume' });
    const field = within(dialog).getByRole('textbox', { name: /Resume name/ });
    await userEvent.clear(field);
    await userEvent.type(field, 'Senior Backend Engineer');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save name' }));
    await waitFor(async () => expect(await titles()).toContain('Senior Backend Engineer'));
    expect((await titles()).includes('Backend Engineer')).toBe(false);
  });

  it('duplicate adds an independent copy', async () => {
    renderLibrary();
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Backend Engineer' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    await waitFor(async () => expect(await titles()).toContain('Copy of Backend Engineer'));
    expect(await titles()).toHaveLength(3);
  });

  it('delete asks for confirmation; cancel keeps it, confirm removes it', async () => {
    renderLibrary();
    await userEvent.click(within(await openDelete()).getByRole('button', { name: 'Cancel' }));
    expect(await titles()).toContain('Backend Engineer');

    await userEvent.click(within(await openDelete()).getByRole('button', { name: 'Delete resume' }));
    await waitFor(async () => expect(await titles()).not.toContain('Backend Engineer'));
    expect(await screen.findByText('Deleted “Backend Engineer”')).toBeTruthy();
  });

  it('sorts by name and remembers the choice', async () => {
    renderLibrary();
    await resumeList();
    await userEvent.click(screen.getByRole('button', { name: /Sort by/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Name (A–Z)' }));
    await waitFor(async () => expect(await titles()).toEqual(['Backend Engineer', 'Fresher – Software Engineer']));
    cleanup();
    renderLibrary();
    await waitFor(async () => expect(await titles()).toEqual(['Backend Engineer', 'Fresher – Software Engineer']));
  });

  it('reflects changes made in another tab without reloading', async () => {
    renderLibrary();
    expect(await titles()).toHaveLength(2);
    const tab = await otherTab();
    await tab.resumes.create(createResume({ title: 'Made in another tab' }));
    await waitFor(async () => expect(await titles()).toContain('Made in another tab'));
    tab.close();
  });
});

describe('damaged and newer data', () => {
  it('shows set-aside (quarantined) records and lets the user delete them permanently', async () => {
    const tab = await otherTab();
    await tab.db.resumes.put({ id: 'broken', schemaVersion: 1, title: 42 });
    tab.close();
    renderLibrary();
    expect(await screen.findByText('1 resume could not be opened')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download data for unreadable resume 1' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Delete unreadable resume 1 permanently' }));
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(screen.queryByText('1 resume could not be opened')).toBeNull());
  });

  it('counts resumes saved by a newer app version without touching them', async () => {
    const tab = await otherTab();
    await tab.db.resumes.put({ ...structuredClone(allFixtures.shortFresher), id: 'future', schemaVersion: 7 });
    tab.close();
    renderLibrary();
    expect(await screen.findByText('1 resume was saved by a newer version of ProgressMiles')).toBeTruthy();
  });
});

describe('backup reminder', () => {
  it('appears 30 days after the last backup when there are changes since, and can be postponed', async () => {
    const tab = await otherTab();
    await tab.settings.set('backup.lastExportedAt', new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString());
    await tab.resumes.create(createResume({ title: 'Changed after the backup' }));
    renderLibrary();
    expect(await screen.findByText('Time to back up your resumes')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Remind me in 30 days' }));
    await waitFor(() => expect(screen.queryByText('Time to back up your resumes')).toBeNull());
    expect(await tab.settings.get('backup.reminderDismissedAt')).not.toBeNull();
    tab.close();
  });

  it('does not nag a new user', async () => {
    const tab = await otherTab();
    await tab.resumes.create(createResume({ title: 'Brand new' }));
    tab.close();
    renderLibrary();
    expect(await titles()).toEqual(['Brand new']);
    expect(screen.queryByText('Time to back up your resumes')).toBeNull();
  });
});

const unavailable = async (): Promise<OpenResult> => ({
  status: 'unavailable',
  error: new StorageUnavailableError(),
});

describe('storage states', () => {
  it('falls back to temporary mode when the browser does not allow storage, with a persistent warning', async () => {
    renderLibrary(unavailable);
    expect(await screen.findByText(/Temporary mode\./)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Download a backup' })).toBeTruthy();
    // The app still works, in memory.
    await userEvent.click(await screen.findByRole('button', { name: 'Create resume' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Create resume' }));
    expect(await screen.findByText(/^Editor for /)).toBeTruthy();
  });

  it('explains when even temporary mode cannot start', async () => {
    renderLibrary(unavailable, unavailable);
    expect(await screen.findByText('Your resumes can’t be opened in this browser')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Create resume' })).toBeNull();
  });

  it('stops using storage when all data is deleted in another tab, and can start again', async () => {
    const tab = await otherTab();
    await tab.resumes.create(createResume({ title: 'Soon gone' }));
    renderLibrary();
    expect(await titles()).toEqual(['Soon gone']);
    await deleteEverything({ store: tab, ...tab.location });
    expect(await screen.findByText('All ProgressMiles data was deleted')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Start again' }));
    expect(await screen.findByRole('heading', { name: 'No resumes yet' })).toBeTruthy();
  });

  it('explains when the database belongs to a newer app version', async () => {
    renderLibrary(async () => ({ status: 'newer-version', error: new NewerDataError() }));
    expect(await screen.findByText('A newer version of ProgressMiles saved your data')).toBeTruthy();
  });
});
