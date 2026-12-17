import { useState, type ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from './Button.tsx';

const overlayClass = 'fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4';
const modalClass = 'w-full max-w-lg rounded-card border border-line-subtle bg-canvas shadow-xl outline-none';

type DialogProps = {
  title: string;
  /** Wider panel, for media such as the intro video. Default false. */
  wide?: boolean;
  children: ReactNode | ((opts: { close: () => void }) => ReactNode);
  /** Allow closing by clicking outside. Escape always closes. Default true. */
  isDismissable?: boolean;
  role?: 'dialog' | 'alertdialog';
};

/**
 * Modal dialog: focus is trapped inside, moved to the first focusable element on open,
 * restored to the trigger on close; Escape closes; background is inert (aria-modal).
 * Use inside <DialogTrigger> (uncontrolled) or with ModalOverlay isOpen (controlled, see ConfirmDialog).
 */
export function Dialog({ title, children, wide = false, isDismissable = true, role = 'dialog' }: DialogProps) {
  return (
    <ModalOverlay isDismissable={isDismissable} className={overlayClass}>
      <Modal className={wide ? modalClass.replace('max-w-lg', 'max-w-3xl') : modalClass}>
        <AriaDialog role={role} className="max-h-[85dvh] overflow-auto p-4 sm:p-6 outline-none">
          {({ close }) => (
            <>
              <Heading slot="title" className="text-xl font-semibold text-ink">
                {title}
              </Heading>
              <div className="mt-3 text-ink">{typeof children === 'function' ? children({ close }) : children}</div>
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

type ConfirmDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** "danger" for destructive actions (delete, erase). */
  tone?: 'primary' | 'danger';
  /** May be async; the dialog shows a pending state and stays open with an error message if it throws. */
  onConfirm: () => void | Promise<void>;
};

/**
 * Confirmation for consequential actions (role="alertdialog").
 * Cancel comes first so it receives initial focus — a stray Enter never confirms a destructive action.
 */
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!pending) {
          setError(null);
          onOpenChange(open);
        }
      }}
      isDismissable={!pending}
      isKeyboardDismissDisabled={pending}
      className={overlayClass}
    >
      <Modal className={modalClass}>
        <AriaDialog role="alertdialog" className="p-6 outline-none">
          <Heading slot="title" className="text-xl font-semibold text-ink">
            {title}
          </Heading>
          <div className="mt-3 text-ink">{children}</div>
          {error ? (
            <p
              role="alert"
              className="mt-4 flex gap-2 rounded-control bg-danger-subtle p-3 text-sm font-medium text-danger"
            >
              <span aria-hidden="true">×</span>
              <span>
                <span className="sr-only">Error: </span>
                {error}
              </span>
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            {/* Initial focus on the least destructive action (WAI-ARIA APG alertdialog pattern). */}
            {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
            <Button variant="secondary" onPress={() => onOpenChange(false)} isDisabled={pending} autoFocus>
              {cancelLabel}
            </Button>
            <Button
              variant={tone === 'danger' ? 'danger' : 'primary'}
              onPress={() => void confirm()}
              isPending={pending}
            >
              {confirmLabel}
            </Button>
          </div>
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
