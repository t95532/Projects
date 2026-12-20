import { memo, useEffect, useState, useRef } from 'react';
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
export function SectionPicker({ items, onJump }: Props) {
  return (
    <select
      aria-label="Sections · Jump to section"
      className="min-h-11 w-30 min-w-0 cursor-pointer rounded-control border border-line-strong bg-surface px-2 text-sm font-semibold text-primary"
      value=""
      onChange={(e) => {
        const dest = items.find((i) => i.target === e.target.value);
        if (dest) onJump(dest);
      }}
    >
      <option value="">Sections</option>
      {items.map((i) => (
        <option key={i.target} value={i.target}>
          {i.label}
        </option>
      ))}
    </select>
  );
}
export const SectionRail = memo(
  function SectionRail({ items, onJump }: Props) {
    const [active, setActive] = useState(items[0]?.target);
    const rail = useRef<HTMLElement>(null);
    useEffect(() => {
      let frame = 0;
      function update() {
        frame = 0;
        const line = Math.min(230, window.innerHeight * 0.35);
        let current = items[0]?.target;
        for (const item of items) {
          const el = document.getElementById(item.target);
          if (!el) continue;
          if (el.getBoundingClientRect().top > line) break;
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
    useEffect(() => {
      if (!active) return;
      const list = rail.current;
      const button = list?.querySelector<HTMLElement>('[aria-current]');
      if (!list || !button || list.contains(document.activeElement)) return;
      const top = button.offsetTop;
      if (top < list.scrollTop || top + button.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top - list.clientHeight / 2;
    }, [active]);
    return (
      <nav
        ref={rail}
        aria-label="Jump to section"
        className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] min-w-0 self-start overflow-y-auto p-1 xl:block"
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
  },
  (prev, next) =>
    prev.onJump === next.onJump &&
    prev.items.length === next.items.length &&
    prev.items.every((item, i) => {
      const other = next.items[i];
      return item.target === other?.target && item.label === other.label && item.sectionId === other.sectionId;
    }),
);
