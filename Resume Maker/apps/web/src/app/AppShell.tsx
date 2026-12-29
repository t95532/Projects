import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useHref, useLocation, useNavigate } from 'react-router';
import { RouterProvider as AriaRouterProvider } from 'react-aria-components';
import { APP_NAME } from '../components/Page.tsx';
import { markRouteFocus } from '../components/routeFocus.ts';
import { focusNow, movedIntoField } from '../lib/focusGuard.ts';
import { ToastRegion } from '../components/ui/Toast.tsx';
import { TemporaryModeBanner } from './StorageNotice.tsx';
import { UpdateBanner } from './UpdateBanner.tsx';
import { StoreProvider } from './StoreProvider.tsx';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/#gallery', label: 'Templates', end: true },
  { to: '/resumes', label: 'My resumes', end: false },
  { to: '/profile', label: 'My profile', end: false },
  { to: '/jobs', label: 'Careers', end: false },
  { to: '/privacy', label: 'Privacy', end: false },
] as const;

/**
 * After client-side navigation, move focus to the new page's h1 and announce the page title,
 * so keyboard and screen-reader users know the page changed (WCAG 2.4.3, 4.1.3).
 * Initial load keeps the browser's default focus.
 */
function useRouteFocus(): string {
  const location = useLocation();
  // Compare against the previous path (not a "first render" flag): StrictMode runs effects twice in dev.
  const previousPath = useRef(location.pathname);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const target = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    // Same page (first load or a change of #fragment): the browser scrolls by itself, but it cannot
    // reach a section that loads later (Privacy's "Your data" is lazy), so reveal it once it exists.
    if (previousPath.current === location.pathname) return target ? revealSection(target, false) : undefined;
    previousPath.current = location.pathname;
    let cancelReveal: (() => void) | undefined;
    const before = focusNow();
    // Wait one frame so the new route has rendered and set document.title.
    const id = requestAnimationFrame(() => {
      setAnnouncement(document.title);
      // Someone already typing in a field of the new page keeps their place (slow devices, lib/focusGuard.ts).
      if (movedIntoField(before)) return;
      const heading = document.querySelector<HTMLElement>('main [data-route-heading]');
      heading?.focus();
      markRouteFocus();
      window.scrollTo(0, 0);
      // A link to a section (/privacy#your-data) lands on that section and moves focus to it.
      if (target) cancelReveal = revealSection(target, true);
    });
    return () => {
      cancelAnimationFrame(id);
      cancelReveal?.();
    };
  }, [location.pathname, location.hash]);

  return announcement;
}

/**
 * Scroll the element with this id into view, waiting up to about 2 s for it to render, and
 * optionally focus it (its own tabIndex=-1, or the first tabIndex=-1 heading inside it).
 * Returns a function that stops waiting.
 */
function revealSection(id: string, moveFocus: boolean): () => void {
  let frame = 0;
  let tries = 0;
  const before = focusNow();
  const step = () => {
    // Waiting for the section can take a while: if the person has meanwhile moved into a field, leave them there.
    if (movedIntoField(before)) return;
    const el = document.getElementById(id);
    if (!el) {
      if (++tries < 120) frame = requestAnimationFrame(step);
      return;
    }
    el.scrollIntoView({ block: 'start' });
    if (moveFocus) {
      // Not el.tabIndex: that is -1 for every element that cannot take focus, not only tabindex="-1".
      const focusable = el.hasAttribute('tabindex') ? el : el.querySelector<HTMLElement>('[tabindex="-1"]');
      focusable?.focus({ preventScroll: true });
    }
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

export function AppShell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const shellWidth = pathname.startsWith('/resumes/') ? 'max-w-7xl' : 'max-w-5xl';
  const announcement = useRouteFocus();

  return (
    // React Aria's documented router integration takes the hook itself; it calls it during render.
    // oxlint-disable-next-line react/hooks
    <AriaRouterProvider navigate={(to) => void navigate(to)} useHref={useHref}>
      <div className="flex min-h-dvh flex-col bg-canvas">
        <a
          href="#main"
          className="sr-only rounded-control bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50"
        >
          Skip to main content
        </a>

        <header className="border-b border-line-subtle bg-canvas">
          <div
            className={`mx-auto flex w-full ${shellWidth} flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6`}
          >
            <NavLink
              to="/"
              className="flex min-h-11 items-center gap-2 rounded-control font-bold text-ink no-underline"
            >
              <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
              <span>{APP_NAME}</span>
            </NavLink>
            <nav aria-label="Main" className="w-full sm:w-auto">
              <ul className="flex flex-wrap justify-center gap-1 sm:justify-end">
                {NAV.map((item) => (
                  <li key={item.to} className="min-w-0 grow basis-[30%] sm:grow-0 sm:basis-auto">
                    {item.to === '/#gallery' ? (
                      <Link
                        to={item.to}
                        className="flex min-h-11 items-center justify-center rounded-control px-1 text-sm font-medium text-ink no-underline hover:bg-surface-sunken sm:px-3"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center justify-center rounded-control px-1 text-center text-sm font-medium no-underline sm:px-3 ${
                            isActive
                              ? 'bg-primary-subtle text-primary underline decoration-2 underline-offset-4'
                              : 'text-ink hover:bg-surface-sunken'
                          }`
                        }
                      >
                        {item.to === '/jobs' && (
                          <svg
                            aria-hidden="true"
                            focusable="false"
                            className="mr-1.5 size-4 shrink-0"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="2" y="7" width="20" height="14" rx="2" />
                            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 4 20 0M12 13v3" />
                          </svg>
                        )}
                        {item.label}
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <UpdateBanner width={shellWidth} />
          <StoreProvider>
            <TemporaryModeBanner width={shellWidth} />
            <Outlet />
          </StoreProvider>
        </main>

        <footer className="border-t border-line-subtle bg-surface">
          <div
            className={`mx-auto flex w-full ${shellWidth} flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-sm text-ink-muted sm:px-6`}
          >
            <p>Saved in this browser. Back up your work in Privacy.</p>
            <Link
              to="/help"
              className="inline-flex min-h-11 items-center rounded-control px-1 font-semibold text-primary underline underline-offset-4"
            >
              Help
            </Link>
            <p>{APP_NAME} · early preview</p>
          </div>
        </footer>

        <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="route-announcer">
          {announcement}
        </div>
        <ToastRegion />
      </div>
    </AriaRouterProvider>
  );
}
