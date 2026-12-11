import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useHref, useLocation, useNavigate } from 'react-router';
import { RouterProvider as AriaRouterProvider } from 'react-aria-components';
import { APP_NAME } from '../components/Page.tsx';
import { markRouteFocus } from '../components/routeFocus.ts';
import { ToastRegion } from '../components/ui/Toast.tsx';
import { TemporaryModeBanner } from './StorageNotice.tsx';
import { StoreProvider } from './StoreProvider.tsx';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/resumes', label: 'My resumes', end: false },
  { to: '/profile', label: 'My profile', end: false },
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
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    // Wait one frame so the new route has rendered and set document.title.
    const id = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('main [data-route-heading]');
      heading?.focus();
      markRouteFocus();
      setAnnouncement(document.title);
      window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [location.pathname]);

  return announcement;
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
              <ul className="grid grid-cols-2 gap-1 min-[360px]:grid-cols-4 sm:flex">
                {NAV.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex min-h-11 items-center justify-center rounded-control px-3 text-sm font-medium no-underline ${
                          isActive
                            ? 'bg-primary-subtle text-primary underline decoration-2 underline-offset-4'
                            : 'text-ink hover:bg-surface-sunken'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <StoreProvider>
            <TemporaryModeBanner />
            <Outlet />
          </StoreProvider>
        </main>

        <footer className="border-t border-line-subtle bg-surface">
          <div
            className={`mx-auto flex w-full ${shellWidth} flex-wrap justify-between gap-2 px-4 py-5 text-sm text-ink-muted sm:px-6`}
          >
            <p>Saved in this browser. Back up your work in Privacy.</p>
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
