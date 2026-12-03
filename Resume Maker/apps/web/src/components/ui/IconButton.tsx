import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import type { ButtonProps as AriaButtonProps } from 'react-aria-components';
import { buttonClass, type ButtonVariant } from './Button.tsx';
import { Tooltip } from './Overlay.tsx';

type IconButtonProps = Omit<AriaButtonProps, 'className' | 'children' | 'aria-label'> & {
  /** Accessible name; also shown as a tooltip on hover and keyboard focus. */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
};

/** Icon-only button with a 44 × 44 px target. The label is the accessible name and the tooltip. */
export function IconButton({ label, icon, variant = 'secondary', ...rest }: IconButtonProps) {
  return (
    <Tooltip content={label}>
      <AriaButton {...rest} aria-label={label} className={buttonClass(variant, 'w-11 shrink-0 px-0')}>
        {icon}
      </AriaButton>
    </Tooltip>
  );
}

const svg = (d: string) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const icons = {
  up: svg('M10 16V4M4.5 9.5 10 4l5.5 5.5'),
  down: svg('M10 4v12M4.5 10.5 10 16l5.5-5.5'),
  remove: svg('M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10'),
  plus: svg('M10 4v12M4 10h12'),
  undo: svg('M7.5 5 3.5 9l4 4M4 9h8a4.5 4.5 0 0 1 0 9H9'),
  redo: svg('M12.5 5l4 4-4 4M16 9H8a4.5 4.5 0 0 0 0 9h3'),
  chevronDown: svg('M5 7.5l5 5 5-5'),
  chevronRight: svg('M7.5 5l5 5-5 5'),
};
