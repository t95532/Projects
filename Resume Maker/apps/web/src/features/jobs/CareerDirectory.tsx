import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import { inputClass } from '../../components/ui/field.tsx';

import { Button } from '../../components/ui/Button.tsx';
import { employers, type Employer } from './employers.ts';
const linkClass =
  'inline-flex min-h-11 items-center rounded-control font-semibold text-primary underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-focus';

function CareerLink({ name, url, hidden = false }: { name: string; url: string; hidden?: boolean }) {
  return (
    <a
      className={linkClass}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      tabIndex={hidden ? -1 : undefined}
      aria-label={`${name} Careers (opens in a new tab)`}
    >
      {name} Careers
    </a>
  );
}

/** One run of the headline strip. The second, identical run makes the loop seamless and stays out of keyboard navigation. */
function TickerRun({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {employers.map(({ name, sector, url }) => (
        <li key={name} className="flex shrink-0 items-center gap-2 px-4 whitespace-nowrap">
          <CareerLink name={name} url={url} hidden={hidden} />
          <span className="text-sm text-ink-muted">{sector}</span>
          <span aria-hidden="true" className="pl-4 text-ink-muted">
            •
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Keep names readable as more companies join the directory. */
const PX_PER_MS = 0.048;
/** A press that moves less than this is a click, not a drag. */
const DRAG_PX = 5;

/** Keeps the offset inside the first copy, so the strip loops without an edge either way. */
function wrap(offset: number, run: number) {
  if (offset < 0) return offset + run;
  if (offset >= run) return offset - run;
  return offset;
}

/**
 * Moves the strip like a news channel's headline ticker and lets people drag it left or right with a mouse (touch
 * screens swipe it natively). Stops while pointed at, while a link has keyboard focus and while held; resumes shortly
 * after a swipe. Skipped when the system asks for reduced motion (a still list is shown then).
 */
function useTicker(scroller: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    function listen<K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
      capture = false,
    ) {
      el?.addEventListener(type, handler, { signal: events.signal, capture });
    }
    let offset = el.scrollLeft;
    let last = performance.now();
    let hovered = el.matches(':hover');
    let focused = el.contains(document.activeElement);
    let touching = false;
    let resumeAt = 0;
    let drag: { x: number; from: number; moved: boolean } | undefined;
    let swallowClick = false;
    let frame = requestAnimationFrame(function tick(now) {
      const run = el.scrollWidth / 2;
      if (Math.abs(el.scrollLeft - offset) > 1) offset = el.scrollLeft; // moved by a swipe or by focus
      if (!motion.matches && !hovered && !focused && !touching && !drag && now >= resumeAt)
        offset += Math.min(now - last, 100) * PX_PER_MS;
      if (run && !touching) {
        offset = wrap(offset, run);
        el.scrollLeft = offset;
      }
      last = now;
      frame = requestAnimationFrame(tick);
    });
    listen('pointerenter', (e) => (hovered = e.pointerType === 'mouse'));
    listen('pointerleave', () => (hovered = false));
    listen('focusin', () => (focused = true));
    listen('focusout', (e) => (focused = e.relatedTarget instanceof Node && el.contains(e.relatedTarget)));
    listen('touchstart', () => (touching = true));
    const finishTouch = () => {
      touching = false;
      resumeAt = performance.now() + 1500;
    };
    listen('touchend', finishTouch);
    listen('touchcancel', finishTouch);
    listen('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      drag = { x: e.clientX, from: offset, moved: false };
    });
    listen('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < DRAG_PX) return;
      if (!drag.moved) el.setPointerCapture(e.pointerId);
      drag.moved = true;
      const next = drag.from - dx;
      offset = wrap(next, el.scrollWidth / 2);
      drag.from += offset - next;
      el.scrollLeft = offset;
    });
    const release = () => {
      swallowClick = drag?.moved ?? false;
      drag = undefined;
      resumeAt = performance.now() + 1500;
    };
    listen('pointerup', release);
    listen('pointercancel', release);
    // A drag that ends on a link must not open it.
    listen(
      'click',
      (e) => {
        if (!swallowClick) return;
        swallowClick = false;
        e.preventDefault();
        e.stopPropagation();
      },
      true,
    );
    listen('dragstart', (e) => e.preventDefault());
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, [scroller]);
}

/** Company links in a scrolling headline strip. With "reduce motion" on, a still list is shown instead. */
function HeadlineStrip() {
  const scroller = useRef<HTMLDivElement>(null);
  useTicker(scroller);
  return (
    <div className="mt-4 flex min-w-0 items-stretch overflow-hidden rounded-card border border-line-subtle bg-surface">
      <span className="flex shrink-0 items-center bg-primary px-3 text-sm font-semibold text-on-primary">Careers</span>
      <div
        ref={scroller}
        className="career-ticker-mask relative min-w-0 flex-1 cursor-grab overflow-x-auto overscroll-x-contain select-none active:cursor-grabbing motion-reduce:hidden"
      >
        <div className="career-ticker flex w-max">
          <TickerRun />
          <TickerRun hidden />
        </div>
      </div>
      <ul className="hidden max-h-48 overflow-y-auto min-w-0 flex-1 flex-wrap items-center gap-x-4 px-4 py-1 motion-reduce:flex">
        {employers.map(({ name, url }) => (
          <li key={name}>
            <CareerLink name={name} url={url} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Matches({ matches }: { matches: Employer[] }) {
  return (
    <ul className="mt-4 grid max-h-96 overflow-y-auto gap-3 sm:grid-cols-3">
      {matches.map(({ name, sector, url }) => (
        <li
          key={name}
          className="min-w-0 rounded-card border border-line-subtle bg-surface px-4 pt-2 pb-4 wrap-anywhere"
        >
          <CareerLink name={name} url={url} />
          <p className="text-sm">{sector}</p>
          <p className="mt-1 text-sm text-ink-muted">{new URL(url).hostname}</p>
        </li>
      ))}
    </ul>
  );
}

export const CareerDirectory = memo(function CareerDirectory() {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = employers.filter(({ name, sector }) => (name + ' ' + sector).toLowerCase().includes(term));
  return (
    <section aria-label="Company career sites" className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Company career sites</h2>
        <label className="flex w-full min-w-0 flex-col gap-1.5 text-sm font-semibold sm:max-w-64">
          Find a company
          <input
            placeholder="Company name or sector"
            autoComplete="off"
            className={`${inputClass} font-normal focus:outline-3 focus:outline-solid focus:outline-focus focus:outline-offset-2`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-muted">
          {employers.length} companies · Official career sites open in a new tab.
        </p>
        {!term && (
          <Button variant="secondary" aria-expanded={expanded} onPress={() => setExpanded(!expanded)}>
            {expanded ? 'Collapse directory' : 'Show all companies'}
          </Button>
        )}
      </div>
      <output className="mt-3 block text-sm text-ink-muted">
        {term &&
          (matches.length
            ? `${matches.length} ${matches.length === 1 ? 'company' : 'companies'}`
            : 'No company found. Try another name or clear the search.')}
      </output>
      {!term && !expanded && <HeadlineStrip />}
      {(term || expanded) && matches.length > 0 && <Matches matches={matches} />}
    </section>
  );
});
