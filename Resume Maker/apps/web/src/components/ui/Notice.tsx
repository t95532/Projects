import type { ReactNode } from 'react';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<NoticeTone, { box: string; icon: string; label: string; glyph: string }> = {
  info: { box: 'border-primary bg-primary-subtle', icon: 'text-primary', label: 'Information', glyph: 'i' },
  success: { box: 'border-success bg-success-subtle', icon: 'text-success', label: 'Success', glyph: '✓' },
  warning: { box: 'border-warning bg-warning-subtle', icon: 'text-warning', label: 'Warning', glyph: '!' },
  danger: { box: 'border-danger bg-danger-subtle', icon: 'text-danger', label: 'Error', glyph: '×' },
};

type NoticeProps = { tone?: NoticeTone; title: string; children?: ReactNode };

/**
 * Static inline message. Status is conveyed by icon + visually-hidden label + text, never colour alone
 * (WCAG 1.4.1). For messages that appear dynamically, use the live-region announcer instead.
 */
export function Notice({ tone = 'info', title, children }: NoticeProps) {
  const t = tones[tone];
  return (
    <div className={`flex gap-3 rounded-card border-l-4 p-4 ${t.box}`}>
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-current text-sm font-bold ${t.icon}`}
      >
        {t.glyph}
      </span>
      <div className="text-sm text-ink">
        <p className="font-semibold">
          <span className="sr-only">{t.label}: </span>
          {title}
        </p>
        {children ? <div className="mt-1 text-ink-muted">{children}</div> : null}
      </div>
    </div>
  );
}
