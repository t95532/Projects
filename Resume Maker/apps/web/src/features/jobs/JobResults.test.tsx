import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import { JobResults, JobCard } from './JobResults.tsx';

afterEach(cleanup);
const synthetic = { id: 'test', title: 'Synthetic test role' };
it('reports pending, unavailable and empty results separately', () => {
  const { rerender } = render(<JobResults result={{ status: 'loading' }} />);
  expect(screen.getByRole('status')).toBeTruthy();
  rerender(<JobResults result={{ status: 'error' }} />);
  expect(screen.getByRole('alert')).toBeTruthy();
  rerender(<JobResults result={{ status: 'ready', jobs: [] }} />);
  expect(screen.getByText(/No jobs match/)).toBeTruthy();
});
it('omits missing fields and unsafe links, and renders descriptions as text', () => {
  for (const url of ['javascript:alert(1)', 'https://example.org/', 'https://other.example/jobs/1']) {
    const { container, unmount } = render(
      <JobCard job={{ ...synthetic, description: '<img src=x>', posting: { url, approvedHost: 'example.org' } }} />,
    );
    expect(container.querySelector('img,a,button')).toBeNull();
    expect(container.textContent).toContain('<img src=x>');
    unmount();
  }
});
it('derives only supported facets and filters synthetic results', async () => {
  render(
    <JobResults
      result={{
        status: 'ready',
        jobs: [
          { ...synthetic, location: 'Remote' },
          { id: 'test2', title: 'Synthetic office role', location: 'Delhi' },
        ],
      }}
    />,
  );
  expect(screen.queryByLabelText('Company')).toBeNull();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Remote');
  expect(screen.getAllByRole('article')).toHaveLength(1);
});
