import type { ReactNode } from 'react';
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import type { ButtonProps as AriaButtonProps, LinkProps as AriaLinkProps } from 'react-aria-components';
import { Spinner } from './Spinner.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold ' +
  'transition-colors outline-offset-2 cursor-pointer select-none ' +
  'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 data-[pending]:cursor-wait ' +
  'data-[focus-visible]:outline-3 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary data-[hovered]:bg-primary-hover data-[pressed]:bg-primary-hover',
  secondary:
    'border border-line-strong bg-canvas text-ink data-[hovered]:border-primary data-[hovered]:bg-primary-subtle data-[pressed]:bg-surface-sunken',
  ghost: 'text-primary data-[hovered]:bg-primary-subtle',
  danger: 'bg-danger text-on-primary data-[hovered]:brightness-90',
};

export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}

type ButtonProps = Omit<AriaButtonProps, 'className' | 'children'> & {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
};

/**
 * Accessible button (React Aria): keyboard, press and focus-visible handling built in. Min target 44px.
 * `isPending` keeps the button focusable, blocks presses and announces the busy state to screen readers.
 */
export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonProps) {
  return (
    <AriaButton {...rest} className={buttonClass(variant, className)}>
      {({ isPending }) => (
        <>
          {isPending ? <Spinner label="Working…" size="sm" /> : null}
          <span>{children}</span>
        </>
      )}
    </AriaButton>
  );
}

type ButtonLinkProps = Omit<AriaLinkProps, 'className' | 'children'> & {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
};

/** A navigation link styled as a button. Uses client-side routing via the React Aria RouterProvider. */
export function ButtonLink({ variant = 'primary', className = '', children, ...rest }: ButtonLinkProps) {
  return (
    <AriaLink {...rest} className={buttonClass(variant, `no-underline ${className}`)}>
      {children}
    </AriaLink>
  );
}
