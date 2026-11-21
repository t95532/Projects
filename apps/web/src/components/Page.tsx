import { useEffect, type ReactNode } from 'react';

export const APP_NAME = 'ApplyMate AI';

type PageProps = {
  /** Visible h1 and document title. Every route has exactly one h1. */
  title: string;
  /** Optional different document title (e.g. landing page). */
  documentTitle?: string;
  intro?: ReactNode;
  children: ReactNode;
};

/**
 * Route page wrapper: sets document.title (WCAG 2.4.2) and renders the single h1.
 * The h1 is the focus target after client-side navigation (see AppShell).
 */
export function Page({ title, documentTitle, intro, children }: PageProps) {
  useEffect(() => {
    document.title = documentTitle ?? `${title} · ${APP_NAME}`;
  }, [title, documentTitle]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 data-route-heading tabIndex={-1} className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {title}
      </h1>
      {intro ? <div className="mt-3 max-w-prose text-lg text-ink-muted">{intro}</div> : null}
      <div className="mt-8">{children}</div>
    </div>
  );
}
