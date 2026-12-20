import { createResume, type ResumeDocument } from '@applymate/resume-schema';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoreProvider } from '../../app/StoreProvider.tsx';
import { toastQueue, ToastRegion } from '../../components/ui/Toast.tsx';
import { readDraft, writeDraft } from '../../repositories/local/draftStore.ts';
import { openLocalStore, type LocalStore } from '../../repositories/local/store.ts';
import { EditorPage } from './EditorPage.tsx';

let seq = 0;
let factory: IDBFactory;
let dbName: string;
let channel: string;
let tab: LocalStore;
let doc: ResumeDocument;

const opener = () => openLocalStore({ name: dbName, channelName: channel, deps: { indexedDB: factory, IDBKeyRange } });
// Budget for a save to finish on a slow, busy machine (Phase 9 M4: 4 s failed once on battery while other test
// files ran). It is a time limit for slow machines, not a speed check: speed is measured in performance tests.
const SAVE_WAIT = { timeout: 15_000 };

async function otherTab() {
  const r = await opener();
  if (r.status !== 'ok') throw new Error('could not open second tab');
  return r.store;
}

function renderEditor(id: string = doc.id) {
  const router = createMemoryRouter(
    [
      { path: '/resumes', element: <p>Library</p> },
      { path: '/resumes/:id', element: <EditorPage /> },
    ],
    { initialEntries: [`/resumes/${id}`] },
  );
  return render(
    <StoreProvider open={opener}>
      <RouterProvider router={router} />
      <ToastRegion />
    </StoreProvider>,
  );
}

const stored = async () => {
  const d = await tab.resumes.get(doc.id);
  if (!d) throw new Error('resume missing');
  return d;
};
const field = (label: RegExp | string) => screen.findByRole('textbox', { name: label });
const status = () => screen.getByTestId('save-status').textContent ?? '';
const waitSaved = () => waitFor(() => expect(status()).toMatch(/^Saved/), SAVE_WAIT);
const sectionHeadings = () =>
  screen
    .getAllByRole('heading', { level: 2 })
    .map((h) => h.textContent?.replace('Hidden', '').trim())
    .filter((t) => !['About this resume', 'Design', 'ATS check', 'Job match', 'Personal details'].includes(t ?? ''));

async function axeViolations(container: Element) {
  const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return r.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`));
}

beforeEach(async () => {
  factory = new IDBFactory();
  dbName = `ed-${++seq}`;
  channel = `ed-chan-${seq}`;
  tab = await otherTab();
  doc = await tab.resumes.create(createResume({ title: 'Data Analyst' }));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  tab.close();
  for (const t of toastQueue.visibleToasts) toastQueue.close(t.key);
  for (const n of document.querySelectorAll('[role="log"] > [role="img"]')) n.remove();
});

describe('loading', () => {
  it('opens the resume with personal details and every default section, without axe violations', async () => {
    const { container } = renderEditor();
    expect(await screen.findByRole('heading', { level: 1, name: 'Data Analyst' })).toBeTruthy();
    expect(await field(/Full name/)).toBeTruthy();
    expect(sectionHeadings()).toEqual([
      'Professional Summary',
      'Work Experience',
      'Education',
      'Technical Skills',
      'Projects',
      'Certifications',
    ]);
    expect(status()).toMatch(/^Saved/);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('shows "not found" for unknown and malformed ids', async () => {
    renderEditor('0000-missing');
    expect(await screen.findByText('Resume not found')).toBeTruthy();
    cleanup();
    renderEditor('bad id!');
    expect(await screen.findByText('Resume not found')).toBeTruthy();
  });
});

describe('autosave', () => {
  it('saves typing after a short delay and reports the status', async () => {
    renderEditor();
    await userEvent.type(await field(/Full name/), 'Asha Rao');
    expect(status()).toMatch(/Unsaved changes|Saving/);
    await waitSaved();
    expect((await stored()).basics.fullName).toBe('Asha Rao');
    expect((await stored()).revision).toBeGreaterThan(1);
  });

  it('saves immediately when the page is hidden', async () => {
    renderEditor();
    await userEvent.type(await field(/Full name/), 'Ravi');
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    // The save starts at once, not after the 800 ms autosave pause: no timer can have run inside act().
    // (Was "saved within 500 ms", which failed on a busy machine although the save started at once.)
    expect(status()).toMatch(/^Saving/);
    await waitSaved();
    expect((await stored()).basics.fullName).toBe('Ravi');
  });

  it('keeps an emergency copy when the page is hidden, and removes it once the save completes (N6)', async () => {
    localStorage.clear();
    renderEditor();
    await userEvent.type(await field(/Full name/), 'Meera');
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    // Written synchronously, before the asynchronous save could finish.
    expect(readDraft(doc.id)?.doc.basics.fullName).toBe('Meera');
    await waitSaved();
    expect(readDraft(doc.id)).toBeUndefined();
  });

  it('restores edits from a page that closed before saving them, as an undoable change (N6)', async () => {
    writeDraft(doc.id, doc.revision, { ...doc, basics: { ...doc.basics, fullName: 'Typed before closing' } });
    renderEditor();
    expect(await field(/Full name/)).toHaveProperty('value', 'Typed before closing');
    expect(await screen.findByText('Restored changes that were not saved when the page closed')).toBeTruthy();
    await waitSaved();
    expect((await stored()).basics.fullName).toBe('Typed before closing');
    expect(readDraft(doc.id)).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: /^Undo/ }));
    expect(await field(/Full name/)).toHaveProperty('value', '');
  });

  it('ignores an emergency copy when a newer version was saved since (never overwrites newer work)', async () => {
    writeDraft(doc.id, doc.revision, { ...doc, basics: { ...doc.basics, fullName: 'Old draft' } });
    await tab.resumes.save({ ...doc, basics: { ...doc.basics, fullName: 'Saved later' } }, doc.revision);
    renderEditor();
    expect(await field(/Full name/)).toHaveProperty('value', 'Saved later');
    expect(readDraft(doc.id)).toBeUndefined();
    expect(screen.queryByText('Restored changes that were not saved when the page closed')).toBeNull();
  });

  it('never stores control characters or text over the limit', async () => {
    renderEditor();
    const name = await field(/Full name/);
    fireEvent.change(name, { target: { value: `A\u0007B${'x'.repeat(200)}` } });
    await waitSaved();
    const saved = (await stored()).basics.fullName;
    expect(saved.startsWith('AB')).toBe(true);
    expect(saved).toHaveLength(100);
  });
});

describe('undo and redo', () => {
  it('undoes and redoes with the buttons and keyboard shortcuts, and saves the result', async () => {
    renderEditor();
    const name = await field(/Full name/);
    await userEvent.type(name, 'Asha');
    await userEvent.click(screen.getByRole('button', { name: 'Undo: Edit full name' }));
    expect(name).toHaveProperty('value', '');
    await userEvent.click(screen.getByRole('button', { name: 'Redo: Edit full name' }));
    expect(name).toHaveProperty('value', 'Asha');

    await userEvent.click(name);
    await userEvent.keyboard('{Control>}z{/Control}');
    expect(name).toHaveProperty('value', '');
    await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(name).toHaveProperty('value', 'Asha');
    await userEvent.keyboard('{Control>}z{/Control}');
    await waitSaved();
    expect((await stored()).basics.fullName).toBe('');
  });
});

describe('undo with fields that keep local text', () => {
  it('undo/redo also update date and skills fields', async () => {
    renderEditor();
    const skills = await screen.findByRole('region', { name: 'Technical Skills' });
    await userEvent.click(within(skills).getByRole('button', { name: 'Add skill group' }));
    const list = await within(skills).findByRole('textbox', { name: 'Skills' });
    await userEvent.type(list, 'Python, SQL');
    await userEvent.click(screen.getByRole('button', { name: /^Undo: Edit skills/ }));
    expect(list).toHaveProperty('value', '');
    await userEvent.click(screen.getByRole('button', { name: /^Redo: Edit skills/ }));
    expect(list).toHaveProperty('value', 'Python, SQL');

    const experience = screen.getByRole('region', { name: 'Work Experience' });
    await userEvent.click(within(experience).getByRole('button', { name: 'Add position' }));
    const start = await within(experience).findByRole('group', { name: 'Start date' });
    const year = within(start).getByRole('textbox', { name: 'Year' });
    await userEvent.type(year, '2021');
    expect(year).toHaveProperty('value', '2021');
    await userEvent.click(screen.getByRole('button', { name: 'Undo: Edit start date' }));
    expect(year).toHaveProperty('value', '');
    await userEvent.click(screen.getByRole('button', { name: 'Redo: Edit start date' }));
    expect(year).toHaveProperty('value', '2021');
    await waitSaved();
    const exp = (await stored()).sections.find((s) => s.kind === 'experience');
    expect(exp?.kind === 'experience' && exp.items[0]?.dates.start).toEqual({ year: 2021 });
  });
});

describe('inline checks', () => {
  it('shows an email error after leaving the field and lists it under Checks with a link to the field', async () => {
    renderEditor();
    const email = await field(/^Email/);
    await userEvent.type(email, 'asha@');
    expect(email.getAttribute('aria-invalid')).toBeNull(); // not while first typing
    await userEvent.tab();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter an email like name@example.com.')).toBeTruthy();

    await userEvent.click(screen.getByText(/^Checks:/));
    await userEvent.click(screen.getByRole('button', { name: 'Go to field: Personal details, Enter your full name.' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Full name/ })));
    expect(screen.getByText('Enter your full name.')).toBeTruthy();
  });
});

describe('sections and entries', () => {
  it('adds a position, fills it in, adds bullets with Enter, and saves it', async () => {
    renderEditor();
    const experience = await screen.findByRole('region', { name: 'Work Experience' });
    await userEvent.click(within(experience).getByRole('button', { name: 'Add position' }));
    const role = await within(experience).findByRole('textbox', { name: 'Job title' });
    await waitFor(() => expect(document.activeElement).toBe(role));
    await userEvent.type(role, 'Analyst');
    await userEvent.type(within(experience).getByRole('textbox', { name: 'Employer' }), 'Acme');
    await userEvent.click(within(experience).getByRole('button', { name: 'Add bullet point' }));
    const b1 = await within(experience).findByRole('textbox', { name: 'Bullet 1' });
    await userEvent.type(b1, 'Built dashboards{Enter}');
    const b2 = await within(experience).findByRole('textbox', { name: 'Bullet 2' });
    await waitFor(() => expect(document.activeElement).toBe(b2));
    await userEvent.type(b2, 'Cut reporting time by 40%');
    expect(within(experience).getByRole('heading', { level: 3 }).textContent).toBe('Position 1: Analyst, Acme');
    await waitSaved();

    const exp = (await stored()).sections.find((s) => s.kind === 'experience');
    expect(exp?.kind === 'experience' && exp.items[0]).toMatchObject({ role: 'Analyst', organization: 'Acme' });
    expect(exp?.kind === 'experience' && exp.items[0]?.bullets.map((b) => b.content[0]?.text)).toEqual([
      'Built dashboards',
      'Cut reporting time by 40%',
    ]);
  });

  it('enters dates: commits valid years only and explains invalid ones', async () => {
    renderEditor();
    const experience = await screen.findByRole('region', { name: 'Work Experience' });
    await userEvent.click(within(experience).getByRole('button', { name: 'Add position' }));
    const start = await within(experience).findByRole('group', { name: 'Start date' });
    await userEvent.selectOptions(within(start).getByRole('combobox', { name: 'Month' }), '3');
    const year = within(start).getByRole('textbox', { name: 'Year' });
    await userEvent.type(year, '20');
    await userEvent.tab();
    expect(within(start).getByText('Enter a 4-digit year from 1900 to 2100.')).toBeTruthy();
    expect(year.getAttribute('aria-invalid')).toBe('true');
    await userEvent.type(year, '21');
    await userEvent.click(within(experience).getByText('I currently work here'));
    expect(within(experience).queryByRole('group', { name: 'End date' })).toBeNull();
    await waitSaved();
    const exp = (await stored()).sections.find((s) => s.kind === 'experience');
    expect(exp?.kind === 'experience' && exp.items[0]?.dates).toEqual({
      start: { year: 2021, month: 3 },
      end: 'present',
    });
  });

  it('stores skills typed as a comma-separated list', async () => {
    renderEditor();
    const skills = await screen.findByRole('region', { name: 'Technical Skills' });
    await userEvent.click(within(skills).getByRole('button', { name: 'Add skill group' }));
    await userEvent.type(await within(skills).findByRole('textbox', { name: 'Skills' }), 'Python, SQL,  Power BI');
    await waitSaved();
    const s = (await stored()).sections.find((x) => x.kind === 'technicalSkills');
    expect(s?.kind === 'technicalSkills' && s.groups[0]?.skills).toEqual(['Python', 'SQL', 'Power BI']);
  });

  it('moves a section with the keyboard, keeps focus on the button and announces the new position', async () => {
    renderEditor();
    const down = await screen.findByRole('button', { name: 'Move Professional Summary down' });
    down.focus();
    await userEvent.keyboard('{Enter}');
    expect(sectionHeadings().slice(0, 2)).toEqual(['Work Experience', 'Professional Summary']);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Professional Summary down' })),
    );
    expect(screen.getByText('Moved Professional Summary to position 2 of 6.')).toBeTruthy();
    // At the top, "up" is disabled; focus moves to the enabled "down" button instead of being lost.
    await userEvent.click(screen.getByRole('button', { name: 'Move Professional Summary up' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Professional Summary down' })),
    );
    await waitSaved();
    expect((await stored()).sections[0]?.kind).toBe('summary');
  });

  it('hides a section from the resume and removes one with undo', async () => {
    renderEditor();
    await userEvent.click(await screen.findByRole('switch', { name: 'Show on resume: Projects' }));
    expect(screen.getByRole('heading', { level: 2, name: /Projects\s*Hidden/ })).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Remove Certifications section' }));
    expect(sectionHeadings()).not.toContain('Certifications');
    expect(await screen.findByText('Removed “Certifications”')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Undo: Remove Certifications' }));
    expect(sectionHeadings()).toContain('Certifications');
    await waitSaved();
    const saved = await stored();
    expect(saved.sections.find((s) => s.kind === 'projects')?.visible).toBe(false);
    expect(saved.sections.some((s) => s.kind === 'certifications')).toBe(true);
  });

  it('adds a section from the menu and focuses it', async () => {
    renderEditor();
    await userEvent.click(await screen.findByRole('button', { name: 'Add section' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Languages' }));
    const toggle = await screen.findByRole('button', { name: 'Languages' });
    await waitFor(() => expect(document.activeElement).toBe(toggle));
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('design', () => {
  it('changes template and page settings with undo, and saves them', async () => {
    renderEditor();
    await userEvent.click(await screen.findByRole('tab', { name: 'Design' }));
    const design = await screen.findByRole('region', { name: 'Design' });
    await userEvent.click(within(design).getByRole('button', { name: 'Choose a template…' }));
    const gallery = await screen.findByRole('dialog', { name: 'Choose a template' });
    expect(within(gallery).getAllByRole('radio')).toHaveLength(14);
    await userEvent.click(within(gallery).getByRole('radio', { name: /Professional Two-Column/ }));
    await userEvent.click(within(gallery).getByRole('button', { name: 'Done' }));
    expect(within(design).getByText('Professional Two-Column')).toBeTruthy();
    await userEvent.selectOptions(within(design).getByRole('combobox', { name: 'Page size' }), 'Letter');
    await userEvent.selectOptions(within(design).getByRole('combobox', { name: 'Margins' }), 'narrow');
    await waitSaved();
    let saved = await stored();
    expect(saved.templateId).toBe('professional-two-column');
    expect(saved.settings).toMatchObject({ pageSize: 'Letter', margins: 'narrow' });

    await userEvent.click(screen.getByRole('button', { name: 'Undo: Change margins' }));
    await waitSaved();
    saved = await stored();
    expect(saved.settings.margins).toBe('normal');
  });

  it('offers the preview in a dialog on narrow screens (no worker is started until it opens)', async () => {
    renderEditor();
    expect(await screen.findByRole('button', { name: 'Show preview and download' })).toBeTruthy();
  });
});

describe('ATS check', () => {
  it('explains formatting risks for a new resume and updates as the resume is filled in', async () => {
    renderEditor();
    await userEvent.click(await screen.findByRole('tab', { name: 'Review' }));
    const ats = await screen.findByRole('region', { name: 'ATS check' });
    expect(within(ats).getByText(/no overall score/)).toBeTruthy();
    expect(within(ats).getByText('Name missing')).toBeTruthy();
    expect(within(ats).getAllByText(/^How to fix:/).length).toBeGreaterThan(0);
    await userEvent.click(await screen.findByRole('tab', { name: 'Content' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Full name/ }), 'Asha Rao');
    await userEvent.click(await screen.findByRole('tab', { name: 'Review' }));
    expect(within(ats).getByText('Name present')).toBeTruthy();
    expect(within(ats).queryByText('Name missing')).toBeNull();
  });

  it('ATS check and Job match come after the resume content (build first, then check)', async () => {
    renderEditor();
    await userEvent.click(await screen.findByRole('tab', { name: 'Review' }));
    const ats = await screen.findByRole('region', { name: 'ATS check' });
    const job = screen.getByRole('region', { name: 'Job match' });
    await userEvent.click(await screen.findByRole('tab', { name: 'Content' }));
    const addSection = screen.getByRole('button', { name: 'Add section' });
    expect(addSection.compareDocumentPosition(ats) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ats.compareDocumentPosition(job) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('other tabs', () => {
  it('loads changes from another tab automatically when there are no local changes', async () => {
    renderEditor();
    const name = await field(/Full name/);
    await tab.resumes.save({ ...doc, basics: { ...doc.basics, fullName: 'From other tab' } }, doc.revision);
    await waitFor(() => expect(name).toHaveProperty('value', 'From other tab'));
    expect(await screen.findByText('Updated with changes made in another tab')).toBeTruthy();
  });

  it('pauses autosave on a conflict and lets the user keep their version', async () => {
    renderEditor();
    const name = await field(/Full name/);
    await userEvent.type(name, 'Mine');
    await tab.resumes.save({ ...doc, basics: { ...doc.basics, fullName: 'Theirs' } }, doc.revision);
    const alert = await screen.findByRole('alert', {}, SAVE_WAIT);
    expect(within(alert).getByText('This resume was changed in another tab')).toBeTruthy();
    expect(status()).toBe('Autosave paused');
    expect((await stored()).basics.fullName).toBe('Theirs');

    await userEvent.click(within(alert).getByRole('button', { name: 'Keep my version' }));
    await waitSaved();
    expect((await stored()).basics.fullName).toBe('Mine');
  });

  it('can load the other version instead', async () => {
    renderEditor();
    await userEvent.type(await field(/Full name/), 'Mine');
    await tab.resumes.save({ ...doc, basics: { ...doc.basics, fullName: 'Theirs' } }, doc.revision);
    const alert = await screen.findByRole('alert', {}, SAVE_WAIT);
    await userEvent.click(within(alert).getByRole('button', { name: 'Load the other version' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveProperty('value', 'Theirs'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('warns when the resume is deleted in another tab and can save it as a new resume', async () => {
    renderEditor();
    await userEvent.type(await field(/Full name/), 'Keep me');
    await tab.resumes.delete(doc.id);
    const alert = await screen.findByRole('alert', {}, SAVE_WAIT);
    expect(within(alert).getByText('This resume was deleted in another tab')).toBeTruthy();
    await userEvent.click(within(alert).getByRole('button', { name: 'Save as a new resume' }));
    await waitFor(async () => {
      const list = await tab.resumes.list();
      expect(list.items.map((i) => i.fullName)).toEqual(['Keep me']);
    });
  });
});
