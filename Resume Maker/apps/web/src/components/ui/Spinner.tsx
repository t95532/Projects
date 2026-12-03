import { ProgressBar } from 'react-aria-components';

type SpinnerProps = { label: string; size?: 'sm' | 'md' };

/** Indeterminate progress indicator with an accessible name (role="progressbar"). */
export function Spinner({ label, size = 'md' }: SpinnerProps) {
  const dim = size === 'sm' ? 'size-4' : 'size-6';
  return (
    <ProgressBar isIndeterminate aria-label={label} className="inline-flex">
      <svg
        viewBox="0 0 24 24"
        className={`${dim} animate-spin motion-reduce:animate-none`}
        fill="none"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </ProgressBar>
  );
}

/**
 * Placeholder shape while content loads. Decorative: the loading container must set
 * aria-busy="true" and include a Spinner or text that names what is loading.
 */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-surface-sunken motion-reduce:animate-none ${className}`}
    />
  );
}
