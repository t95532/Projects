/**
 * Resume editor in real browsers: autosave to IndexedDB, persistence across reloads, undo/redo
 * shortcuts, keyboard reordering, inline checks, multiple tabs, accessibility and reflow.
 */
import { expect, test, type Page } from './fixtures.ts';
import { expectNoAxeViolations, expectNoHorizontalOverflow } from './helpers.ts';

// Long journeys: WebKit projects get a 90 s budget per test in playwright.config.ts (not a retry).

const FIREFOX_AXE_CRASH =
  'R11: Firefox content process crashes while axe-core runs on the editor (cause not isolated; see ACCESSIBILITY_GUIDELINES.md)';

const saveStatus = (page: Page) => page.getByTestId('save-status');
const fullNameField = (p: Page) => p.getByRole('textbox', { name: /Full name/ });
const headlineField = (p: Page) => p.getByRole('textbox', { name: /^Headline/ });
const conflictIn = (p: Page) => p.getByRole('alert').filter({ hasText: 'This resume was changed in another tab' });
const expectSaved = (page: Page) => expect(saveStatus(page)).toHaveText(/^Saved/);
const section = (page: Page, name: string) => page.getByRole('region', { name });
const sectionHeadings = (page: Page) =>
  // Resume sections only: their h2 holds the collapse button (fixed panels such as Design do not).
  page.locator('main section h2 > button > span:not(.rounded-control)');

/** Creates a resume from the library and returns its editor URL. */
async function newResume(page: Page, title = 'Data Analyst') {
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill(title);
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeVisible();
  // Dismiss the "Created" toast: on phone widths it covers the bottom of the page for 8 s and could
  // receive a tap meant for the editor (suspected cause of one unreproduced failure; see TESTING_STRATEGY §5).
  const created = page
    .getByRole('region', { name: /Notifications/ })
    .getByRole('button', { name: 'Dismiss notification' });
  // It also closes by itself after 8 s, so it may already be gone on a slow run: click it only if present.
  await created.click({ timeout: 2000 }).catch(() => undefined);
  await expect(created).toHaveCount(0, { timeout: 15_000 });
  return page.url();
}

test('fills in a resume, autosaves it and keeps everything after a reload', async ({ page }) => {
  await newResume(page);
  await page.getByRole('textbox', { name: /Full name/ }).fill('Asha Rao');
  await page.getByRole('textbox', { name: /^Email/ }).fill('asha@example.com');
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+91 98765 43210');

  const experience = section(page, 'Work Experience');
  await experience.getByRole('button', { name: 'Add position' }).click();
  await expect(experience.getByRole('textbox', { name: 'Job title' })).toBeFocused();
  await page.keyboard.type('Data Analyst');
  await experience.getByRole('textbox', { name: 'Employer' }).fill('Flipkart');
  const start = experience.getByRole('group', { name: 'Start date' });
  await start.getByRole('combobox', { name: 'Month' }).selectOption('7');
  await start.getByRole('textbox', { name: 'Year' }).fill('2022');
  await experience.getByText('I currently work here').click();
  await experience.getByRole('button', { name: 'Add bullet point' }).click();
  await expect(experience.getByRole('textbox', { name: 'Bullet 1' })).toBeFocused();
  await page.keyboard.type('Built sales dashboards in Power BI');
  await page.keyboard.press('Enter');
  await expect(experience.getByRole('textbox', { name: 'Bullet 2' })).toBeFocused();
  await page.keyboard.type('Automated weekly reports with Python');

  await expectSaved(page);
  await page.reload();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha Rao');
  await expect(page.getByRole('textbox', { name: /^Email/ })).toHaveValue('asha@example.com');
  const reloaded = section(page, 'Work Experience');
  await expect(reloaded.getByRole('heading', { level: 3 })).toHaveText('Position 1: Data Analyst, Flipkart');
  await expect(reloaded.getByRole('group', { name: 'Start date' }).getByRole('textbox', { name: 'Year' })).toHaveValue(
    '2022',
  );
  await expect(reloaded.getByRole('checkbox', { name: 'I currently work here' })).toBeChecked();
  await expect(reloaded.getByRole('textbox', { name: 'Bullet 2' })).toHaveValue('Automated weekly reports with Python');
});

test('leaving the editor right after typing still saves', async ({ page }) => {
  await newResume(page, 'Before rename');
  await page.getByRole('textbox', { name: 'Resume name' }).fill('After rename');
  // Leave immediately (before the autosave delay); the editor saves on the way out.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' }).click();
  await expect(page.getByRole('list', { name: 'Resumes' }).getByRole('heading', { level: 2 })).toHaveText([
    'After rename',
  ]);
});

test('undo and redo with keyboard shortcuts', async ({ page }) => {
  await newResume(page);
  const name = page.getByRole('textbox', { name: /Full name/ });
  await name.fill('Asha');
  await expect(page.getByRole('button', { name: 'Undo: Edit full name' })).toBeEnabled();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(name).toHaveValue('');
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(name).toHaveValue('Asha');
  await expectSaved(page);
  await page.reload();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Asha');
});

test('keyboard: reorder sections; focus stays on the control and the order is saved', async ({ page }) => {
  await newResume(page);
  const down = page.getByRole('button', { name: 'Move Professional Summary down' });
  await down.focus();
  await page.keyboard.press('Enter');
  await expect(sectionHeadings(page).first()).toHaveText('Work Experience');
  await expect(down).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(sectionHeadings(page).nth(2)).toHaveText('Professional Summary');
  await expectSaved(page);
  await page.reload();
  await expect(sectionHeadings(page)).toHaveText([
    'Work Experience',
    'Education',
    'Professional Summary',
    'Technical Skills',
    'Projects',
    'Certifications',
  ]);
});

test('hide, remove and add sections', async ({ page }) => {
  await newResume(page);
  // Click the switch's label (what users see), not React Aria's visually hidden input.
  await page.getByRole('switch', { name: 'Show on resume: Projects' }).locator('xpath=ancestor::label').click();
  await expect(page.getByRole('switch', { name: 'Show on resume: Projects' })).not.toBeChecked();
  await expect(section(page, 'Projects Hidden')).toBeVisible();
  await page.getByRole('button', { name: 'Remove Certifications section' }).click();
  await expect(section(page, 'Certifications')).toHaveCount(0);
  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByRole('menuitem', { name: 'Languages' }).click();
  await expect(page.getByRole('button', { name: 'Languages', exact: true })).toBeFocused();
  await expectSaved(page);
  await page.reload();
  await expect(section(page, 'Projects Hidden')).toBeVisible();
  await expect(section(page, 'Certifications')).toHaveCount(0);
  await expect(section(page, 'Languages')).toBeVisible();
});

test('inline checks: errors appear after leaving a field and are linked from the Checks list', async ({ page }) => {
  await newResume(page);
  const email = page.getByRole('textbox', { name: /^Email/ });
  await email.fill('asha@');
  await email.blur();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  // The message is linked to the field (and also listed under Checks).
  await expect(email).toHaveAccessibleDescription(/Enter an email like name@example\.com\./);
  await page.getByRole('tab', { name: 'Review', exact: true }).click();
  await page.getByText(/^Checks:/).click();
  await page.getByRole('button', { name: 'Go to field: Personal details, Enter your full name.' }).click();
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeFocused();
});

test('editor has no axe violations with inline errors shown', async ({ page, browserName }) => {
  test.fixme(browserName === 'firefox', FIREFOX_AXE_CRASH);
  await newResume(page);
  const email = page.getByRole('textbox', { name: /^Email/ });
  await email.fill('asha@');
  await email.blur();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await page.getByText(/^Checks:/).click();
  await expectNoAxeViolations(page);
});

test('editor has no axe violations with an entry open', async ({ page, browserName }) => {
  test.fixme(browserName === 'firefox', FIREFOX_AXE_CRASH);
  await newResume(page);
  await section(page, 'Work Experience').getByRole('button', { name: 'Add position' }).click();
  await section(page, 'Work Experience').getByRole('button', { name: 'Add bullet point' }).click();
  await expectNoAxeViolations(page);
});

test('reflows at 320 CSS px with an entry open', async ({ page }) => {
  await newResume(page);
  await section(page, 'Work Experience').getByRole('button', { name: 'Add position' }).click();
  await section(page, 'Work Experience').getByRole('button', { name: 'Add bullet point' }).click();
  await page.setViewportSize({ width: 320, height: 700 });
  await expectNoHorizontalOverflow(page);
});

test('two tabs: changes load in a clean tab; overlapping edits are never silently lost', async ({ page, context }) => {
  const url = await newResume(page);
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByRole('textbox', { name: /Full name/ })).toBeVisible();

  // Tab A edits; clean tab B picks the change up.
  await page.getByRole('textbox', { name: /Full name/ }).fill('From tab A');
  await expectSaved(page);
  await expect(other.getByRole('textbox', { name: /Full name/ })).toHaveValue('From tab A');

  // Both tabs edit. Two outcomes are correct, and neither may lose an edit silently:
  //  - 'conflict': the saves overlap; the tab that saves second pauses and asks which version to keep;
  //  - 'saved':    the saves happen one after the other (e.g. on phones only one tab is visible and hiding
  //                tab B saves it first, or one autosave finishes before the other edit), so both are kept.
  // Which one happens depends on timing; the next test covers the conflict path deterministically.
  await other.getByRole('textbox', { name: /^Headline/ }).fill('Typed in tab B');
  await page.getByRole('textbox', { name: /Full name/ }).fill('Changed again in A');
  const outcome = async () => {
    if ((await conflictIn(other).count()) + (await conflictIn(page).count()) > 0) return 'conflict';
    const a = (await saveStatus(page).textContent()) ?? '';
    const b = (await saveStatus(other).textContent()) ?? '';
    return a.startsWith('Saved') && b.startsWith('Saved') ? 'saved' : 'pending';
  };
  await expect.poll(outcome, { timeout: 8000 }).not.toBe('pending');
  const result = await outcome();

  if (result === 'conflict') {
    expect((await conflictIn(other).count()) + (await conflictIn(page).count())).toBe(1);
    const loser = (await conflictIn(other).count()) === 1 ? other : page;
    await loser.getByRole('alert').getByRole('button', { name: 'Keep my version' }).click();
    await expectSaved(loser);
    await page.reload();
    await other.reload();
    const expected = loser === other ? 'From tab A' : 'Changed again in A';
    await expect(fullNameField(page)).toHaveValue(expected);
    await expect(fullNameField(other)).toHaveValue(expected);
  } else {
    await page.reload();
    await other.reload();
    for (const p of [page, other]) {
      await expect(fullNameField(p)).toHaveValue('Changed again in A');
      await expect(headlineField(p)).toHaveValue('Typed in tab B');
    }
  }
});

/** Writes a newer revision straight into IndexedDB, as an import or a tab whose notification was missed would. */
async function writeNewerRevision(page: Page, id: string, headline: string) {
  await page.evaluate(
    ([resumeId, text]) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('applymate');
        req.onsuccess = () => {
          const tx = req.result.transaction('resumes', 'readwrite');
          const store = tx.objectStore('resumes');
          const get = store.get(resumeId);
          get.onsuccess = () => {
            const rec: unknown = get.result;
            if (typeof rec !== 'object' || rec === null) {
              tx.abort();
              return;
            }
            const revision: unknown = Reflect.get(rec, 'revision');
            const basics: unknown = Reflect.get(rec, 'basics');
            if (typeof revision !== 'number' || typeof basics !== 'object' || basics === null) {
              tx.abort();
              return;
            }
            store.put({ ...rec, revision: revision + 1, basics: { ...basics, headline: text } });
          };
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
          tx.onerror = () => reject(new Error(String(tx.error)));
        };
        req.onerror = () => reject(new Error(String(req.error)));
      }),
    [id, headline] as const,
  );
}

test('a save that meets a newer stored version pauses autosave and lets the user choose', async ({ page }) => {
  const url = await newResume(page);
  const id = url.split('/').pop() ?? '';
  // The stored record moves on without this tab being told; its next save starts from a stale revision.
  await writeNewerRevision(page, id, 'Changed elsewhere');
  await fullNameField(page).fill('My edit');
  const alert = conflictIn(page);
  // Suite default wait (10 s): autosave waits 0.8 s, then the save meets the conflict; under a full run on WebKit this
  // once took just over the 5 s used here before (2026-12-03), and passed 10 of 10 when repeated.
  await expect(alert).toBeVisible();
  await expect(saveStatus(page)).toHaveText('Autosave paused');

  // Typing more while paused is kept locally and never written over the other version.
  await headlineField(page).fill('Still typing');
  await alert.getByRole('button', { name: 'Keep my version' }).click();
  await expectSaved(page);
  await page.reload();
  await expect(fullNameField(page)).toHaveValue('My edit');
  await expect(headlineField(page)).toHaveValue('Still typing');
});

test('after a conflict, "Load the other version" discards local edits and shows the stored version', async ({
  page,
}) => {
  const url = await newResume(page);
  const id = url.split('/').pop() ?? '';
  await writeNewerRevision(page, id, 'Changed elsewhere');
  await fullNameField(page).fill('Discard me');
  await conflictIn(page).getByRole('button', { name: 'Load the other version' }).click();
  await expect(conflictIn(page)).toHaveCount(0);
  await expect(fullNameField(page)).toHaveValue('');
  await expect(headlineField(page)).toHaveValue('Changed elsewhere');
  await expect(saveStatus(page)).toHaveText(/^Saved/);
});

test('unknown resume shows a not-found message', async ({ page }) => {
  await page.goto('/resumes/00000000-0000-4000-8000-000000000000');
  await expect(page.getByText('Resume not found')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to My resumes' })).toBeVisible();
});

test('Studio navigation works from the keyboard and the section navigation', async ({ page }) => {
  await newResume(page);
  const content = page.getByRole('tab', { name: 'Content', exact: true });
  await content.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tabpanel', { name: 'Design' })).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('tabpanel', { name: 'Review' })).toBeVisible();
  await page.keyboard.press('Home');
  await expect(content).toBeFocused();
  // A list beside the form from 1024 px, sideways tabs in the toolbar below that: the same named buttons.
  const rail = page.getByRole('navigation', { name: 'Jump to section' });
  async function jump(label: string) {
    await rail.getByRole('button', { name: 'Jump to ' + label, exact: true }).click();
  }
  const projects = page.getByRole('button', { name: 'Projects', exact: true });
  await projects.click();
  await expect(projects).toHaveAttribute('aria-expanded', 'false');
  await expect(rail).toBeInViewport();
  await expect(rail.getByRole('button', { name: 'Jump to Projects', exact: true })).toBeVisible();
  await jump('Projects');
  await expect(projects).toBeFocused();
  await expect(projects).toHaveAttribute('aria-expanded', 'true');
  await jump('Personal details');
  await expect(page.getByRole('textbox', { name: /Full name/ })).toBeFocused();
});

test('completeness follows the draft, directs focus and appears in My resumes', async ({ page }) => {
  await newResume(page, 'Progress test');
  const review = page.getByRole('tab', { name: 'Review', exact: true });
  const meter = page.getByRole('progressbar', { name: 'Resume completeness' });
  await review.click();
  await expect(meter).toHaveAttribute('value', '0');
  await page.getByRole('button', { name: 'Edit name', exact: true }).click();
  await expect(fullNameField(page)).toBeFocused();
  await fullNameField(page).fill('Meera Shah');
  await review.click();
  await expect(meter).toHaveAttribute('value', '25');
  await page.getByRole('button', { name: 'Edit contact' }).click();
  const email = page.getByRole('textbox', { name: /^Email/ });
  await expect(email).toBeFocused();
  await email.fill('meera@example.com');
  await review.click();
  await page.getByRole('button', { name: 'Edit skills' }).click();
  const add = page.getByRole('button', { name: 'Add skill group', exact: true }).first();
  await expect(add).toBeFocused();
  await add.click();
  await page.getByRole('textbox', { name: 'Skills', exact: true }).fill('SQL, Excel');
  await review.click();
  await expect(meter).toHaveAttribute('value', '75');
  await page.getByRole('button', { name: 'Edit background' }).click();
  await expect(section(page, 'Education').getByRole('button', { name: /Add/ }).first()).toBeFocused();
  await expectSaved(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My resumes' }).click();
  await expect(page.getByRole('progressbar', { name: 'Completeness of Progress test' })).toHaveAttribute('value', '75');
});

test('role suggestions are opt-in, undoable and persist only confirmed content', async ({ page, browserName }) => {
  await newResume(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  const role = page.getByRole('textbox', { name: /Target role/ });
  const stage = page.getByRole('combobox', { name: 'Career stage' });
  await role.fill('Data Scientist');
  await expect(field('Skills')).toHaveCount(0);
  await page.getByRole('button', { name: /^Skill suggestions/ }).click();
  for (const skill of ['Python', 'SQL', 'Machine Learning', 'Pandas', 'Power BI'])
    await expect(button('Add ' + skill)).toBeVisible();
  await button('Add Python').press('Enter');
  await expect(button('Remove Python')).toHaveAttribute('aria-pressed', 'true');
  await button('Done').click();
  await expect(field('Skills')).toHaveValue('Python');
  await button('Undo: Add Python').click();
  await expect(field('Skills')).toHaveCount(0);
  await button('Redo: Add Python').click();
  await button('Manage technical skills').click();
  await button('Add SQL').click();
  await button('Done').click();
  await expect(field('Skills')).toHaveValue('Python, SQL');
  await stage.selectOption('Fresher');
  await button('Draft a summary').click();
  await field('Your degree or training').fill('Statistics graduate');
  await field('Relevant skills').fill('Python and SQL');
  await field('An example of your work').fill('Built a dashboard');
  await expect(field('Summary')).toHaveValue('');
  await expectNoHorizontalOverflow(page);
  if (browserName !== 'firefox') await expectNoAxeViolations(page);
  await button('Add to summary').click();
  const result = 'Statistics graduate with experience in Python and SQL. Built a dashboard.';
  await expect(field('Summary')).toHaveValue(result);
  await expectSaved(page);
  await page.reload();
  await expect(field('Summary')).toHaveValue(result);
  await expect(field('Skills')).toHaveValue('Python, SQL');
  await expect(stage).toHaveValue('General');
  await role.fill('Frontend Developer');
  await page.getByRole('button', { name: /^Skill suggestions/ }).click();
  await expect(button('Add CSS')).toBeVisible();
  await expect(button('Remove Python')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(field('Skills')).toHaveValue('Python, SQL');
});

test('typing straight away on a slow device keeps every letter in the field it was typed in', async ({ page }) => {
  // Frames arrive late, as on a slow phone: focus moves made "a frame later" (to the page heading after opening a
  // resume, to a new entry's first field) used to land mid-word, losing letters or moving them to another field
  // (GitHub WebKit, 2026-12-04 to 2026-12-23). lib/focusGuard.ts keeps the person's place.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf(() => setTimeout(() => raf(cb), 600));
  });
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Create resume' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  await dialog.getByRole('textbox', { name: /Resume name/ }).fill('Data Analyst');
  await dialog.getByRole('button', { name: 'Create resume' }).click();
  const fullName = page.getByRole('textbox', { name: /Full name/ });
  await fullName.click();
  await page.keyboard.type('Asha Rao', { delay: 90 });
  await expect(fullName).toBeFocused();
  await expect(fullName).toHaveValue('Asha Rao');

  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByRole('menuitem', { name: 'Achievements' }).click();
  const award = section(page, 'Achievements');
  await award.getByRole('button', { name: 'Add achievement' }).click();
  const details = award.getByRole('textbox', { name: /Details/ });
  await details.click();
  await page.keyboard.type('Team award.', { delay: 90 });
  await expect(details).toBeFocused();
  await expect(details).toHaveValue('Team award.');
  await expect(award.getByRole('textbox', { name: /^Achievement/ })).toHaveValue('');
});

test('writing guidance preserves work, project and achievement text', async ({ page }) => {
  await newResume(page);
  await page.getByRole('combobox', { name: 'Career stage' }).selectOption('Career change');
  const work = section(page, 'Work Experience');
  await work.getByRole('button', { name: 'Add position' }).click();
  await work.getByRole('button', { name: 'Draft a work bullet' }).click();
  await expect(work.getByText(/Show how a skill from your previous work/)).toBeVisible();
  await work.getByRole('button', { name: 'Add bullet point' }).click();
  await work.getByRole('textbox', { name: 'Bullet 1' }).fill('Worked on reports');
  await expect(work.getByText(/Start with what you personally did/)).toBeVisible();
  const project = section(page, 'Projects');
  await project.getByRole('button', { name: 'Add project' }).click();
  await project.getByRole('button', { name: 'Draft a project bullet' }).click();
  await project.getByRole('textbox', { name: 'What you did' }).fill('Mapped orders');
  await project.getByRole('textbox', { name: 'Tools or methods' }).fill('SQL');
  await project.getByRole('textbox', { name: 'What changed' }).fill('Found gaps');
  await project.getByRole('button', { name: 'Add as new bullet' }).click();
  await expect(project.getByRole('textbox', { name: 'Bullet 1' })).toHaveValue('Mapped orders using SQL. Found gaps.');
  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByRole('menuitem', { name: 'Achievements' }).click();
  const award = section(page, 'Achievements');
  await award.getByRole('button', { name: 'Add achievement' }).click();
  const details = award.getByRole('textbox', { name: /Details/ });
  await details.fill('Team award.');
  await award.getByRole('button', { name: 'Draft an achievement' }).click();
  await award.getByRole('textbox', { name: 'What you did' }).fill('Automated reports');
  await award.getByRole('textbox', { name: 'Tools or methods' }).fill('Python');
  await award.getByRole('textbox', { name: 'What changed' }).fill('Saved time');
  await award.getByRole('button', { name: 'Add to details' }).click();
  await expect(details).toHaveValue('Team award. Automated reports using Python. Saved time.');
  await expect(work.getByRole('textbox', { name: 'Bullet 1' })).toHaveValue('Worked on reports');
});

test('skill picker supports search, deselection, undo and reload', async ({ page, browserName }) => {
  await newResume(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const skills = page.getByRole('textbox', { name: 'Skills', exact: true });
  await page.getByRole('textbox', { name: /Target role/ }).fill('Data Scientist');
  await page.getByRole('button', { name: /^Skill suggestions/ }).click();
  await button('Add Python').click();
  await button('Add SQL').click();
  await button('Remove Python').press('Space');
  await expect(button('Add Python')).toHaveAttribute('aria-pressed', 'false');
  await expect(button('Remove SQL')).toBeVisible();
  await page.getByRole('textbox', { name: 'Search all skills' }).fill('figm');
  await expect(button('Add Figma')).toBeVisible();
  await expect(button('Add Python')).toHaveCount(0);
  if (browserName !== 'firefox') await expectNoAxeViolations(page);
  await button('Done').click();
  await expect(skills).toHaveValue('SQL');
  await button('Undo: Remove Python').click();
  await expect(skills).toHaveValue('Python, SQL');
  await button('Redo: Remove Python').click();
  await expect(skills).toHaveValue('SQL');
  await expectSaved(page);
  await page.reload();
  await expect(skills).toHaveValue('SQL');
  await button('Manage technical skills').click();
  await button('Remove SQL').click();
  await expect(button('Add SQL')).toBeVisible();
  await button('Done').click();
  await expect(skills).toHaveValue('');
});
