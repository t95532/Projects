import { allFixtures } from '@applymate/resume-schema/fixtures';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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

  it('says so when no listed skill is in the ad', async () => {
    render(<JobMatchPanel doc={structuredClone(allFixtures.shortFresher)} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Job ad' }), {
      target: { value: 'We are hiring a friendly person.' },
    });
    expect(await screen.findByRole('heading', { name: /No skills from ApplyMate’s list were found/ })).toBeTruthy();
  });
});
