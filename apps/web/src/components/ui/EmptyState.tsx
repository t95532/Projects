import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  /** Heading level that fits the surrounding outline (default h2). */
  headingLevel?: 2 | 3;
  children?: ReactNode;
  actions?: ReactNode;
};

/** Explains why an area is empty and what the user can do next. */
export function EmptyState({ title, headingLevel = 2, children, actions }: EmptyStateProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 48 48"
        className="mx-auto size-12 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M14 6h14l8 8v26a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M18 22h12M18 28h12M18 34h7" strokeLinecap="round" />
      </svg>
      <Heading className="mt-4 text-lg font-semibold text-ink">{title}</Heading>
      {children ? <div className="mx-auto mt-2 max-w-prose text-sm text-ink-muted">{children}</div> : null}
      {actions ? <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </section>
  );
}
