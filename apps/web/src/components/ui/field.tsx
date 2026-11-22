/**
 * Shared field anatomy: label, optional description, validation error.
 * React Aria wires ids automatically: the input gets aria-labelledby (label),
 * aria-describedby (description + error) and aria-invalid when invalid.
 */
import type { ReactNode } from 'react';
import { FieldError, Label, Text } from 'react-aria-components';
import type { ValidationResult } from 'react-aria-components';

export const inputClass =
  'w-full min-h-11 rounded-control border border-line-strong bg-canvas px-3 py-2 text-base text-ink ' +
  'placeholder:text-ink-muted outline-none ' +
  'data-[focused]:outline-3 data-[focused]:outline-solid data-[focused]:outline-focus data-[focused]:outline-offset-1 ' +
  'data-[invalid]:border-danger data-[invalid]:border-2 ' +
  'data-[disabled]:cursor-not-allowed data-[disabled]:bg-surface-sunken data-[disabled]:text-ink-muted';

export type FieldProps = {
  label: string;
  description?: string;
  /** Custom message, or a function of the native validation result. */
  errorMessage?: string | ((v: ValidationResult) => string);
};

export function FieldLabel({ children, isRequired }: { children: ReactNode; isRequired?: boolean | undefined }) {
  return (
    <Label className="text-sm font-semibold text-ink">
      {children}
      {isRequired ? <span className="ml-1 font-normal text-ink-muted">(required)</span> : null}
    </Label>
  );
}

/**
 * Description and/or a non-blocking warning. Both live in the description slot, so the input's
 * aria-describedby includes the warning. The warning has an icon and a "Warning:" prefix (not colour alone).
 */
export function FieldDescription({ children, warning }: { children?: ReactNode; warning?: string | undefined }) {
  if (!children && !warning) return null;
  return (
    <Text slot="description" className="flex flex-col gap-1 text-sm text-ink-muted">
      {children ? <span>{children}</span> : null}
      {warning ? (
        <span className="flex items-start gap-1.5 font-medium text-warning">
          <span aria-hidden="true" className="font-bold">
            !
          </span>
          <span>
            <span className="sr-only">Warning: </span>
            {warning}
          </span>
        </span>
      ) : null}
    </Text>
  );
}

/** Error text with a non-colour cue (icon + "Error:" prefix for screen readers). */
export function FieldErrorText({ children }: { children?: FieldProps['errorMessage'] }) {
  return (
    <FieldError className="flex items-start gap-1.5 text-sm font-medium text-danger">
      {(v) => (
        <>
          <span aria-hidden="true" className="font-bold">
            ×
          </span>
          <span>
            <span className="sr-only">Error: </span>
            {typeof children === 'function' ? children(v) : (children ?? v.validationErrors.join(' '))}
          </span>
        </>
      )}
    </FieldError>
  );
}
