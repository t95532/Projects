/** Tooltip, Tabs and Menu — thin styled wrappers over React Aria. */
import type { ReactElement, ReactNode } from 'react';
import {
  Menu as AriaMenu,
  MenuItem,
  MenuTrigger,
  OverlayArrow,
  Popover,
  Tab,
  TabList,
  TabPanel,
  Tabs as AriaTabs,
  Tooltip as AriaTooltip,
  TooltipTrigger,
} from 'react-aria-components';
import { Button } from './Button.tsx';

// ── Tooltip ─────────────────────────────────────────────────────────
type TooltipProps = { content: string; children: ReactElement };

/**
 * Supplementary hint on hover AND keyboard focus; dismissed with Escape (WCAG 1.4.13).
 * Never put essential information only in a tooltip — it is unavailable on touch devices.
 */
export function Tooltip({ content, children }: TooltipProps) {
  return (
    <TooltipTrigger delay={500}>
      {children}
      <AriaTooltip offset={8} className="max-w-xs rounded-control bg-ink px-3 py-2 text-sm text-canvas shadow-lg">
        <OverlayArrow>
          <svg width={8} height={8} viewBox="0 0 8 8" className="fill-ink">
            <path d="M0 0 L4 4 L8 0" />
          </svg>
        </OverlayArrow>
        {content}
      </AriaTooltip>
    </TooltipTrigger>
  );
}

// ── Tabs ────────────────────────────────────────────────────────────
export type TabItem = { id: string; label: string; content: ReactNode };

/** Tabs with arrow-key navigation between tabs and Tab to move into the panel. */
export function Tabs({ label, items }: { label: string; items: TabItem[] }) {
  return (
    <AriaTabs className="flex flex-col">
      <TabList aria-label={label} className="grid grid-cols-2 gap-1 border-b border-line-subtle sm:flex sm:flex-wrap">
        {items.map((t) => (
          <Tab
            key={t.id}
            id={t.id}
            className="-mb-px flex min-h-11 cursor-pointer items-center justify-center border-b-2 border-transparent px-1 text-center sm:px-4 text-sm font-medium text-ink-muted outline-none data-[hovered]:text-ink data-[selected]:border-primary data-[selected]:text-primary data-[focus-visible]:outline-3 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus"
          >
            {t.label}
          </Tab>
        ))}
      </TabList>
      {items.map((t) => (
        <TabPanel
          key={t.id}
          id={t.id}
          className="pt-4 outline-none data-[focus-visible]:outline-3 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus"
        >
          {t.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
}

// ── Menu ────────────────────────────────────────────────────────────
export type MenuAction = { id: string; label: string; onAction: () => void; tone?: 'danger' };

/** Action menu button: Enter/Space/ArrowDown opens, arrows move, Escape closes and refocuses the button. */
export function MenuButton({
  label,
  actions,
  children,
}: {
  label: string;
  actions: MenuAction[];
  children?: ReactNode;
}) {
  return (
    <MenuTrigger>
      {/* Accessible name = full label (e.g. "Actions for Data Analyst – Flipkart"); it starts with the
          visible text, satisfying WCAG 2.5.3 Label in Name. */}
      <Button variant="secondary" aria-label={label}>
        {children ?? 'Actions'}
        <span aria-hidden="true">▾</span>
      </Button>
      <Popover className="min-w-48 rounded-control border border-line-strong bg-canvas p-1 shadow-lg outline-none">
        <AriaMenu
          aria-label={label}
          className="outline-none"
          onAction={(key) => actions.find((a) => a.id === String(key))?.onAction()}
        >
          {actions.map((a) => (
            <MenuItem
              key={a.id}
              id={a.id}
              className={`flex min-h-11 cursor-pointer items-center rounded-control px-3 text-sm outline-none data-[focused]:bg-primary-subtle ${
                a.tone === 'danger' ? 'text-danger' : 'text-ink'
              }`}
            >
              {a.label}
            </MenuItem>
          ))}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  );
}
