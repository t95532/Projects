/**
 * Notifications. React Aria's toast API is still UNSTABLE_ in v1.22, so it is wrapped here:
 * the rest of the app only uses `notify()` and <ToastRegion/>. If React Aria changes the API,
 * only this file changes.
 *
 * Accessibility (React Aria): toasts live in a landmark region (F6 to reach it), are announced
 * via a live region, timers pause on hover/focus, and focus is restored when a toast closes.
 * Errors never auto-dismiss (WCAG 2.2.1).
 */
import {
  Button,
  Text,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastQueue as ToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from 'react-aria-components';

export type ToastTone = 'success' | 'info' | 'danger';
export type ToastMessage = { tone: ToastTone; title: string; description?: string };

export const toastQueue = new ToastQueue<ToastMessage>({ maxVisibleToasts: 3 });

const AUTO_DISMISS_MS = 8000;

/** Show a notification. Success/info dismiss after 8 s (paused while hovered/focused); errors stay until closed. */
export function notify(message: ToastMessage): string {
  return toastQueue.add(message, message.tone === 'danger' ? {} : { timeout: AUTO_DISMISS_MS });
}

const toneStyle: Record<ToastTone, { box: string; glyph: string; label: string }> = {
  success: { box: 'border-success', glyph: '✓', label: 'Success' },
  info: { box: 'border-primary', glyph: 'i', label: 'Information' },
  danger: { box: 'border-danger', glyph: '×', label: 'Error' },
};
const glyphColor: Record<ToastTone, string> = { success: 'text-success', info: 'text-primary', danger: 'text-danger' };

export function ToastRegion() {
  return (
    <AriaToastRegion
      queue={toastQueue}
      aria-label="Notifications"
      className="fixed bottom-4 right-4 left-4 z-50 flex flex-col items-end gap-2 outline-none sm:left-auto"
    >
      {({ toast }) => {
        const t = toneStyle[toast.content.tone];
        return (
          <AriaToast
            toast={toast}
            className={`flex w-full max-w-sm items-start gap-3 rounded-card border-l-4 bg-canvas p-4 shadow-lg ring-1 ring-line-subtle outline-none data-[focus-visible]:outline-3 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus ${t.box}`}
          >
            <span aria-hidden="true" className={`mt-0.5 font-bold ${glyphColor[toast.content.tone]}`}>
              {t.glyph}
            </span>
            <ToastContent className="flex flex-1 flex-col text-sm">
              <Text slot="title" className="font-semibold text-ink">
                <span className="sr-only">{t.label}: </span>
                {toast.content.title}
              </Text>
              {toast.content.description ? (
                <Text slot="description" className="text-ink-muted">
                  {toast.content.description}
                </Text>
              ) : null}
            </ToastContent>
            <Button
              slot="close"
              aria-label="Dismiss notification"
              className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted data-[hovered]:bg-surface-sunken data-[focus-visible]:outline-3 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus"
            >
              <span aria-hidden="true">×</span>
            </Button>
          </AriaToast>
        );
      }}
    </AriaToastRegion>
  );
}
