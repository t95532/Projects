// The app opens IndexedDB on start; jsdom has none, so install an in-memory implementation.
import 'fake-indexeddb/auto';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createAppRouter, routes } from './routes.tsx';

// jsdom does not implement scrolling; real browsers do.
beforeAll(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  if (!('scrollIntoView' in Element.prototype)) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => {} });
  }
});
afterEach(cleanup);

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(<RouterProvider router={router} />);
  return { router, ...utils };
}

it.each(['/', '/Projects/'])('keeps navigation links in offline scope at %s', async (base) => {
  const original = window.location.href;
  const state: unknown = window.history.state;
  window.history.replaceState(null, '', base + 'privacy');
  const router = createAppRouter(base);
  const view = render(<RouterProvider router={router} />);
  try {
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const menu = within(nav);
    expect(menu.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe(base);
    expect(menu.getByRole('link', { name: 'Templates' }).getAttribute('href')).toBe(base + '#gallery');
    for (const link of menu.getAllByRole('link')) expect(link.getAttribute('href')?.startsWith(base)).toBe(true);
  } finally {
    view.unmount();
    router.dispose();
    window.history.replaceState(state, '', original);
  }
});

/** axe in jsdom: colour contrast is not computable here — it is covered by tokens.test.ts. */
async function axeViolations(container: Element) {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

const PAGES = [
  { path: '/', h1: 'Your story, on paper.', title: 'ProgressMiles — private resume maker' },
  { path: '/resumes', h1: 'My resumes', title: 'My resumes · ProgressMiles' },
  { path: '/privacy', h1: 'Privacy', title: 'Privacy · ProgressMiles' },
  { path: '/help', h1: 'Help', title: 'Help · ProgressMiles' },
  { path: '/does-not-exist', h1: 'Page not found', title: 'Page not found · ProgressMiles' },
] as const;

describe.each(PAGES)('route $path', ({ path, h1, title }) => {
  it('renders exactly one h1 with the page title', async () => {
    renderAt(path);
    const headings = await screen.findAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveProperty('textContent', h1);
  });

  it('sets a descriptive document title (WCAG 2.4.2)', async () => {
    renderAt(path);
    await waitFor(() => expect(document.title).toBe(title));
  });

  it('has landmarks: banner, main navigation, main, contentinfo', async () => {
    renderAt(path);
    expect(await screen.findByRole('banner')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = renderAt(path);
    await screen.findAllByRole('heading', { level: 1 });
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('keyboard and focus', () => {
  it('the skip link is the first focusable element and targets #main', async () => {
    renderAt('/');
    await screen.findAllByRole('heading', { level: 1 });
    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(document.activeElement).toBe(skip);
    expect(skip.getAttribute('href')).toBe('#main');
    expect(document.getElementById('main')).toBeTruthy();
  });

  it('initial page load does not move focus (browser default is kept)', async () => {
    renderAt('/resumes');
    await screen.findAllByRole('heading', { level: 1 });
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(document.activeElement).toBe(document.body);
    expect(screen.getByTestId('route-announcer').textContent).toBe('');
  });

  it('after navigation, focus moves to the new h1 and the page is announced', async () => {
    renderAt('/');
    await screen.findAllByRole('heading', { level: 1 });
    await userEvent.click(screen.getByRole('link', { name: 'Privacy' }));
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Privacy' });
    await waitFor(() => expect(document.activeElement).toBe(h1));
    await waitFor(() => expect(screen.getByTestId('route-announcer').textContent).toBe('Privacy · ProgressMiles'));
  });

  it('the current page is exposed with aria-current="page"', async () => {
    renderAt('/resumes');
    await screen.findAllByRole('heading', { level: 1 });
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toBe('My resumes');
  });

  it('home links directly to backup and restore', async () => {
    const { router } = renderAt('/');
    await screen.findAllByRole('heading', { level: 1 });
    await userEvent.click(screen.getByRole('link', { name: 'Backup and restore' }));
    await screen.findByRole('heading', { level: 1, name: 'Privacy' });
    expect(router.state.location.pathname).toBe('/privacy');
    expect(router.state.location.hash).toBe('#your-data');
  });
});
