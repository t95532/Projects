import { useEffect, useRef, useState, type RefObject } from 'react';
import { inputClass } from '../../components/ui/field.tsx';

// Manually reviewed links only. See docs/job-discovery/CAREER_LINKS.md (address checked, and the company's terms
// allow plain links or say nothing against them; HSBC excluded: its terms need written permission to link).
// Never populate these URLs from a feed, search criteria or resume data.
const employers = [
  { name: 'Accenture', sector: 'Consulting', url: 'https://www.accenture.com/in-en/careers/jobsearch' },
  { name: 'Adobe', sector: 'Software', url: 'https://careers.adobe.com/us/en/search-results' },
  { name: 'AstraZeneca', sector: 'Pharmaceuticals', url: 'https://careers.astrazeneca.com/search-jobs/jobs-in-india' },
  { name: 'Bosch', sector: 'Engineering', url: 'https://www.bosch.in/careers/job-offers/' },
  { name: 'Citi', sector: 'Banking', url: 'https://jobs.citi.com/location/india/6502/1269750/2/2' },
  { name: 'Cognizant', sector: 'IT services', url: 'https://careers.cognizant.com/india-en/jobs/' },
  {
    name: 'Deloitte',
    sector: 'Consulting',
    url: 'https://southasiacareers.deloitte.com/go/Deloitte-India/718244/',
  },
  { name: 'EY', sector: 'Consulting', url: 'https://www.ey.com/en_in/careers/job-search' },
  { name: 'HP', sector: 'Technology', url: 'https://apply.hp.com/careers' },
  { name: 'IBM', sector: 'IT services', url: 'https://www.ibm.com/in-en/careers/search' },
  {
    name: 'Microsoft',
    sector: 'Software',
    url: 'https://careers.microsoft.com/v2/global/en/locations/india.html',
  },
  { name: 'Wipro', sector: 'IT services', url: 'https://careers.wipro.com/go/India/9649255/' },
] as const;
type Employer = (typeof employers)[number];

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

/** One run of the headline strip. The second, identical run makes the loop seamless and is hidden from everyone. */
function TickerRun({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined} inert={hidden}>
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

/** Time for one full run of the list to pass by. */
const RUN_MS = 60_000;
/** A press that moves less than this is a click, not a drag. */
const DRAG_PX = 5;

/** Keeps the offset inside the first copy, so the strip loops without an edge either way. */
function wrap(offset: number, run: number) {
  if (offset < 1) return offset + run;
  if (offset >= run + 1) return offset - run;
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
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let offset = el.scrollLeft;
    let last = performance.now();
    let hovered = false;
    let focused = false;
    let touching = false;
    let resumeAt = 0;
    let drag: { x: number; from: number; moved: boolean } | undefined;
    let swallowClick = false;
    let frame = requestAnimationFrame(function tick(now) {
      const run = el.scrollWidth / 2;
      if (Math.abs(el.scrollLeft - offset) > 1) offset = el.scrollLeft; // moved by a swipe or by focus
      if (!hovered && !focused && !touching && !drag && now >= resumeAt)
        offset += (Math.min(now - last, 100) * run) / RUN_MS;
      offset = wrap(offset, run);
      el.scrollLeft = offset;
      last = now;
      frame = requestAnimationFrame(tick);
    });
    el.addEventListener('pointerenter', (e) => (hovered = e.pointerType === 'mouse'));
    el.addEventListener('pointerleave', () => (hovered = false));
    el.addEventListener('focusin', () => (focused = true));
    el.addEventListener('focusout', (e) => (focused = e.relatedTarget instanceof Node && el.contains(e.relatedTarget)));
    el.addEventListener('touchstart', () => (touching = true));
    el.addEventListener('touchend', () => {
      touching = false;
      resumeAt = performance.now() + 1500;
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      drag = { x: e.clientX, from: offset, moved: false };
    });
    el.addEventListener('pointermove', (e) => {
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
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    // A drag that ends on a link must not open it.
    el.addEventListener(
      'click',
      (e) => {
        if (!swallowClick) return;
        swallowClick = false;
        e.preventDefault();
        e.stopPropagation();
      },
      true,
    );
    el.addEventListener('dragstart', (e) => e.preventDefault());
    return () => cancelAnimationFrame(frame);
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
      <ul className="hidden min-w-0 flex-1 flex-wrap items-center gap-x-4 px-4 py-1 motion-reduce:flex">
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
    <ul className="mt-4 grid gap-3 sm:grid-cols-3">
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

export function CareerDirectory() {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = employers.filter(({ name }) => name.toLowerCase().includes(term));
  return (
    <section aria-label="Company career sites" className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Company career sites</h2>
        <label className="flex w-full min-w-0 flex-col gap-1.5 text-sm font-semibold sm:max-w-64">
          Find a company
          <input
            placeholder="Company name"
            autoComplete="off"
            className={`${inputClass} font-normal focus:outline-3 focus:outline-solid focus:outline-focus focus:outline-offset-2`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {employers.length} companies. Open an employer’s site in a new tab to check current openings. Your search and
        resume stay here.
      </p>
      <output className="mt-3 block text-sm text-ink-muted">
        {term &&
          (matches.length
            ? `${matches.length} ${matches.length === 1 ? 'company' : 'companies'}`
            : 'No company found. Try another name or clear the search.')}
      </output>
      {!term && <HeadlineStrip />}
      {term && matches.length > 0 && <Matches matches={matches} />}
    </section>
  );
}
