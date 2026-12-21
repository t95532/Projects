import { memo, useEffect, useState, useRef, type RefObject } from 'react';
import type { ResumeDocument } from '@applymate/resume-schema';
import { sectionTitle } from './docOps.ts';
import { fieldDomId } from './issues.ts';
import { sectionToggleId } from './SectionPanel.tsx';

export type Destination = { target: string; label: string; sectionId?: string };
export function destinations(sections: ResumeDocument['sections']): Destination[] {
  return [
    { target: fieldDomId(['title']), label: 'About this resume' },
    { target: fieldDomId(['basics', 'fullName']), label: 'Personal details' },
    ...sections.map((s) => ({
      target: sectionToggleId(s.id),
      sectionId: s.id,
      label: sectionTitle(s) + (s.visible ? '' : ' (hidden)'),
    })),
  ];
}
type Props = { items: Destination[]; onJump: (item: Destination) => void };

/**
 * The section the reader is in: the last one whose start has scrolled above `line()` (px from the top of the
 * window), or a focused section heading that is on screen.
 */
function useActiveSection(items: Destination[], line: () => number): string | undefined {
  const [active, setActive] = useState(items[0]?.target);
  const lineRef = useRef(line);
  useEffect(() => {
    lineRef.current = line;
  });
  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const limit = lineRef.current();
      let current = items[0]?.target;
      for (const item of items) {
        const el = document.getElementById(item.target);
        if (!el) continue;
        if (el.getBoundingClientRect().top > limit) break;
        current = item.target;
      }
      const focused = items.find((item) => item.target === document.activeElement?.id);
      if (focused && document.activeElement) {
        const top = document.activeElement.getBoundingClientRect().top;
        if (top >= 80 && top < window.innerHeight) current = focused.target;
      }
      setActive(current);
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('focusin', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('focusin', schedule);
      cancelAnimationFrame(frame);
    };
  }, [items]);
  return active;
}

/** Keeps the current entry visible inside a scrolling list (vertical rail or sideways tabs), without moving the page. */
function useKeepCurrentInView(list: RefObject<HTMLElement | null>, active: string | undefined, sideways: boolean) {
  useEffect(() => {
    if (!active) return;
    const box = list.current;
    const button = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !button || box.contains(document.activeElement)) return;
    if (sideways) {
      const left = button.offsetLeft;
      if (left < box.scrollLeft || left + button.offsetWidth > box.scrollLeft + box.clientWidth)
        box.scrollTo({ left: left - (box.clientWidth - button.offsetWidth) / 2 });
    } else {
      const top = button.offsetTop;
      if (top < box.scrollTop || top + button.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTo({ top: top - box.clientHeight / 2 });
    }
  }, [active, list, sideways]);
}

const sameItems = (prev: Props, next: Props) =>
  prev.onJump === next.onJump &&
  prev.items.length === next.items.length &&
  prev.items.every((item, i) => {
    const other = next.items[i];
    return item.target === other?.target && item.label === other.label && item.sectionId === other.sectionId;
  });

/** Desktop and laptop (1024 px and up): a list beside the form. */
export const SectionRail = memo(function SectionRail({ items, onJump }: Props) {
  const rail = useRef<HTMLElement>(null);
  const active = useActiveSection(items, () => Math.min(230, window.innerHeight * 0.35));
  useKeepCurrentInView(rail, active, false);
  return (
    <nav
      ref={rail}
      aria-label="Jump to section"
      className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] min-w-0 self-start overflow-y-auto p-1 lg:block"
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">Sections</p>
      {items.map((item) => (
        <button
          type="button"
          key={item.target}
          aria-label={'Jump to ' + item.label}
          aria-current={active === item.target ? 'location' : undefined}
          onClick={() => onJump(item)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-3 py-2 text-left text-sm font-medium text-ink-muted hover:bg-surface-sunken aria-[current=location]:bg-primary-subtle aria-[current=location]:font-semibold aria-[current=location]:text-primary"
        >
          <span
            aria-hidden="true"
            className={
              active === item.target
                ? 'size-1.5 shrink-0 rounded-full bg-primary'
                : 'size-1.5 shrink-0 rounded-full bg-line-strong'
            }
          />
          <span className="min-w-0 wrap-anywhere">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}, sameItems);

/**
 * Phones and tablets (below 1024 px): one row of section tabs in the sticky toolbar that scrolls sideways.
 * Same buttons and names as the rail, so keyboard, screen reader and tests work alike.
 */
export const SectionTabs = memo(function SectionTabs({ items, onJump }: Props) {
  const row = useRef<HTMLElement>(null);
  // A section counts as current once it reaches a little below the toolbar this row sits in.
  const active = useActiveSection(items, () => (row.current?.getBoundingClientRect().bottom ?? 0) + 24);
  useKeepCurrentInView(row, active, true);
  return (
    <nav
      ref={row}
      aria-label="Jump to section"
      className="-mx-4 flex snap-x gap-1 overflow-x-auto overscroll-x-contain px-4 sm:-mx-6 sm:px-6 lg:hidden"
    >
      {items.map((item) => (
        <button
          type="button"
          key={item.target}
          aria-label={'Jump to ' + item.label}
          aria-current={active === item.target ? 'location' : undefined}
          onClick={() => onJump(item)}
          className="min-h-11 shrink-0 cursor-pointer snap-start whitespace-nowrap rounded-full border border-line-subtle px-4 text-sm font-medium text-ink-muted hover:bg-surface-sunken aria-[current=location]:border-primary aria-[current=location]:bg-primary-subtle aria-[current=location]:font-semibold aria-[current=location]:text-primary"
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}, sameItems);
