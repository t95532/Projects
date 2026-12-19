import { useEffect, useRef, type ReactNode } from 'react';
import { shouldRestoreRouteFocus } from './routeFocus.ts';

import { APP_NAME } from '@applymate/resume-schema/brand';

export { APP_NAME };

type PageProps = {
  /** Visible h1 and document title. Every route has exactly one h1. */
  title: string;
  headingContent?: ReactNode;
  renderHeader?: (heading: ReactNode) => ReactNode;
  /** Optional different document title (e.g. landing page). */
  documentTitle?: string;
  intro?: ReactNode;
  /** 'wide' for work areas with a side panel (the editor with its preview). */
  width?: 'normal' | 'wide';
  children: ReactNode;
};

/**
 * Route page wrapper: sets document.title (WCAG 2.4.2) and renders the single h1.
 * The h1 is the focus target after client-side navigation (see AppShell); if a loading-state heading
 * that had focus is replaced by this one, this heading takes focus (routeFocus.ts).
 */
export function Page({
  title,
  headingContent,
  renderHeader,
  documentTitle,
  intro,
  width = 'normal',
  children,
}: PageProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = documentTitle ?? `${title} · ${APP_NAME}`;
  }, [title, documentTitle]);

  useEffect(() => {
    if (shouldRestoreRouteFocus()) heading.current?.focus();
  }, []);

  const h1 = (
    <h1 ref={heading} data-route-heading tabIndex={-1} className="text-page font-semibold tracking-tight text-ink">
      {headingContent ?? title}
    </h1>
  );
  return (
    <div className={`mx-auto w-full ${width === 'wide' ? 'max-w-7xl' : 'max-w-5xl'} px-4 py-8 sm:px-6 sm:py-12`}>
      {renderHeader ? renderHeader(h1) : h1}
      {intro ? <div className="mt-2 max-w-prose text-base leading-relaxed text-ink-muted">{intro}</div> : null}
      <div className="mt-8">{children}</div>
    </div>
  );
}
