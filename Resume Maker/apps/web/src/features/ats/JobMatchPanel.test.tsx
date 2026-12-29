import { allFixtures } from '@applymate/resume-schema/fixtures';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { JobMatchPanel } from './JobMatchPanel.tsx';

afterEach(cleanup);

const AD = `Requirements:
- Strong Java and Spring Boot skills
- Experience with Kubernetes
Nice to have
- AWS is a plus
2+ years of experience in backend development`;

describe('Job match panel', () => {
  it('shows nothing until an ad is pasted, then found and missing skills with honest advice', async () => {
    const { container } = render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
    expect(screen.queryByText(/skills in the ad/)).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Job ad' }), { target: { value: AD } });

    expect(
      await screen.findByRole('heading', { name: /of \d+ skills in the ad are shown in your resume/ }),
    ).toBeTruthy();
    const inResume = screen.getByRole('heading', { name: 'In your resume' }).parentElement!;
    const missing = screen.getByRole('heading', { name: 'Not found in your resume' }).parentElement!;
    expect(within(inResume).getByText('Java')).toBeTruthy();
    expect(within(missing).getByText('Kubernetes')).toBeTruthy();
    expect(within(missing).getByText(/Never add skills you don’t have/)).toBeTruthy();
    expect(screen.getByText('2+ years of experience')).toBeTruthy();
    expect(screen.getByText(/some requirements in the ad may not be recognised/)).toBeTruthy();

    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('says plainly when most of the ad is outside the skills list, and lists the lines to check by hand', async () => {
    const { container } = render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Job ad' }), {
      target: {
        value:
          'Requirements\n- Valid work permit\n- Own tools\n- Experience with forklifts\n- Excel\n- 2+ years of experience',
      },
    });
    expect(await screen.findByText('Most of this ad is outside ProgressMiles’s skills list')).toBeTruthy();
    expect(screen.getByText(/recognised in only 1 of 4 requirement lines/)).toBeTruthy();
    const check = screen.getByRole('heading', { name: 'Check these yourself' }).parentElement!;
    expect(
      within(check)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Valid work permit', 'Own tools', 'Experience with forklifts']);
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it('does not warn when the list covers most of the ad', async () => {
    render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Job ad' }), {
      target: { value: 'Requirements\n- Java\n- SQL\n- Docker\n- Valid work permit' },
    });
    await screen.findByRole('heading', { name: 'Check these yourself' });
    expect(screen.queryByText('Most of this ad is outside ProgressMiles’s skills list')).toBeNull();
  });

  it('says so when no listed skill is in the ad', async () => {
    render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Job ad' }), {
      target: { value: 'We are hiring a friendly person.' },
    });
    expect(await screen.findByRole('heading', { name: /No skills from ProgressMiles’s list were found/ })).toBeTruthy();
  });
});

it('counts each recognised skill once and ignores hidden skills and benefit lines', async () => {
  const doc = structuredClone(allFixtures.shortFresher);
  doc.basics.headline = 'Apache Spark';
  doc.sections = [
    {
      id: 'test-group',
      kind: 'technicalSkills',
      visible: false,
      groups: [{ id: 'test', skills: ['PySpark', 'Azure'] }],
    },
  ];
  const { rerender } = render(<JobMatchPanel doc={doc} />);
  const ad = screen.getByRole('textbox', { name: 'Job ad' });
  fireEvent.change(ad, {
    target: { value: 'Requirements\n- PySpark\n- MLflow\n- MLflow\nPreferred\n- Azure\nBenefits\n- Excel' },
  });
  expect((await screen.findByRole('progressbar', { name: 'Recognised skills covered' })).getAttribute('value')).toBe(
    '0',
  );
  expect(screen.getByText('Required gaps (2) · Other gaps (1)')).toBeTruthy();
  rerender(<JobMatchPanel doc={{ ...doc, sections: doc.sections.map((s) => ({ ...s, visible: true })) }} />);
  expect(screen.getByRole('progressbar').getAttribute('value')).toBe('67');
  fireEvent.change(ad, { target: { value: 'No matching terms here' } });
  await screen.findByRole('heading', { name: /No skills from/ });
  expect(screen.queryByRole('progressbar')).toBeNull();
});

it('announces the result in a live region that is there before the ad (WCAG 4.1.3)', async () => {
  const { container } = render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
  const live = container.querySelector('[aria-live="polite"].sr-only');
  expect(live?.textContent).toBe('');
  await userEvent.click(screen.getByRole('textbox', { name: /Job ad/ }));
  await userEvent.paste('Required: SQL, Python and Kubernetes.');
  const heading = await screen.findByRole('heading', { name: /skills in the ad are shown in your resume/ });
  expect(live?.isConnected).toBe(true);
  expect(live?.textContent).toBe(`Job match: ${heading.textContent}.`);
});
