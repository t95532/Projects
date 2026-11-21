import { useEffect, useId, useState, type ReactNode } from 'react';
import { Checkbox as AriaCheckbox, Switch as AriaSwitch } from 'react-aria-components';
import type { CheckboxProps, SwitchProps } from 'react-aria-components';

type CheckboxFieldProps = Omit<CheckboxProps, 'className' | 'children'> & {
  children: ReactNode;
  /** Shown when the checkbox fails validation (e.g. isRequired and unchecked on submit). */
  errorMessage?: string;
};

/** Mirrors React Aria's render-prop validation state into parent state (render props cannot set state directly). */
function SyncInvalid({ isInvalid, onChange }: { isInvalid: boolean; onChange: (v: boolean) => void }) {
  useEffect(() => onChange(isInvalid), [isInvalid, onChange]);
  return null;
}

/**
 * Checkbox with a 44px hit area; the whole label is clickable.
 * React Aria's Checkbox has no FieldError slot, so the error is rendered here — only while invalid —
 * and linked with aria-describedby.
 */
export function Checkbox({ children, errorMessage, ...rest }: CheckboxFieldProps) {
  const errorId = useId();
  const [invalid, setInvalid] = useState(false);
  const showError = invalid && Boolean(errorMessage);
  return (
    <div className="flex flex-col gap-1">
      <AriaCheckbox
        {...rest}
        {...(showError ? { 'aria-describedby': errorId } : {})}
        className="group flex min-h-11 cursor-pointer items-center gap-3 text-base text-ink data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60"
      >
        {({ isSelected, isInvalid }) => (
          <>
            <SyncInvalid isInvalid={isInvalid} onChange={setInvalid} />
            <span
              aria-hidden="true"
              className={`flex size-5 shrink-0 items-center justify-center rounded border-2 ${
                isInvalid ? 'border-danger' : 'border-line-strong'
              } ${isSelected ? 'border-primary bg-primary text-on-primary' : 'bg-canvas'} group-data-[focus-visible]:outline-3 group-data-[focus-visible]:outline-solid group-data-[focus-visible]:outline-offset-2 group-data-[focus-visible]:outline-focus`}
            >
              {isSelected ? (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </span>
            <span>{children}</span>
          </>
        )}
      </AriaCheckbox>
      {showError ? (
        <span id={errorId} className="flex gap-1.5 text-sm font-medium text-danger">
          <span aria-hidden="true" className="font-bold">
            ×
          </span>
          <span>
            <span className="sr-only">Error: </span>
            {errorMessage}
          </span>
        </span>
      ) : null}
    </div>
  );
}

type ToggleProps = Omit<SwitchProps, 'className' | 'children'> & { children: ReactNode };

/** On/off switch (role="switch"). Use for settings that take effect immediately. */
export function Switch({ children, ...rest }: ToggleProps) {
  return (
    <AriaSwitch
      {...rest}
      className="group flex min-h-11 cursor-pointer items-center gap-3 text-base text-ink data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60"
    >
      {({ isSelected }) => (
        <>
          <span
            aria-hidden="true"
            className={`flex h-6 w-11 shrink-0 items-center rounded-full border-2 px-0.5 transition-colors ${
              isSelected ? 'border-primary bg-primary' : 'border-line-strong bg-surface-sunken'
            } group-data-[focus-visible]:outline-3 group-data-[focus-visible]:outline-solid group-data-[focus-visible]:outline-offset-2 group-data-[focus-visible]:outline-focus`}
          >
            <span
              className={`size-4 rounded-full transition-transform ${
                isSelected ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-ink-muted'
              }`}
            />
          </span>
          <span>{children}</span>
          <span className="text-sm text-ink-muted">{isSelected ? 'On' : 'Off'}</span>
        </>
      )}
    </AriaSwitch>
  );
}
