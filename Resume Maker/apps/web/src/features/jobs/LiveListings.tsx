import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { JobResults } from './JobResults.tsx';
import { available, DAY, snapshot, type Snapshot } from './openings.ts';

import { searchOpenings, type Filters } from './jobSearch.ts';

type SearchProps = { filters: Filters; revision?: number | string; clearLocation?: () => void };
type Feed = Snapshot | 'loading' | 'offline' | 'error';

function useOpenings() {
  const [feed, setFeed] = useState<Feed>('loading');

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let current: AbortController | undefined;
    const refresh = () => {
      void load();
    };
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 30000);

    let active = true;
    async function load() {
      current?.abort();
      const controller = new AbortController();
      current = controller;
      if (!navigator.onLine) {
        setFeed('offline');
        return;
      }
      const deadline = window.setTimeout(() => controller.abort(), 15000);
      setFeed('loading');
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'jobs/openings-v2.json', {
          signal: controller.signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
          redirect: 'error',
          mode: 'same-origin',
        });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
          throw new Error('Listings unavailable');
        const data = snapshot.parse(await response.json());
        if (active && current === controller) {
          tick();
          setFeed(data);
        }
      } catch {
        if (active && current === controller) setFeed(navigator.onLine ? 'error' : 'offline');
      } finally {
        window.clearTimeout(deadline);
      }
    }
    void load();
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    document.addEventListener('visibilitychange', tick);
    return () => {
      active = false;
      current?.abort();
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return { feed, now };
}

export function LiveListings(props: SearchProps) {
  const [attempt, reload] = useState(0);
  return <ListingPanel key={attempt} {...props} retry={() => reload((n) => n + 1)} />;
}
function ListingPanel({ filters, retry, revision, clearLocation }: SearchProps & { retry: () => void }) {
  const { feed, now } = useOpenings();
  const data = typeof feed === 'object' ? feed : null;
  const active = useMemo(() => (data ? available(data, now) : []), [data, now]);
  const jobs = useMemo(() => searchOpenings(active, filters), [active, filters]);
  const anywhere = useMemo(
    () => (!jobs.length && filters.location ? searchOpenings(active, { ...filters, location: '' }).length : 0),
    [jobs, active, filters],
  );
  if (feed === 'loading')
    return (
      <div className="py-4">
        <JobResults result={{ status: 'loading' }} />
      </div>
    );
  return (
    <section className="mt-6 grid min-w-0 gap-4" aria-label="Remote job listings">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Remote openings in India</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {data && (
              <>
                Updated{' '}
                <time dateTime={new Date(data.updated).toISOString()}>
                  {new Date(data.updated).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: 'Asia/Kolkata',
                  })}{' '}
                  IST
                </time>{' '}
                ·{' '}
              </>
            )}
            Sourced from{' '}
            <a
              href="https://himalayas.app/"
              className="font-semibold text-primary underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Himalayas
            </a>
          </p>
        </div>
        <Button variant="secondary" onPress={retry}>
          Refresh listings
        </Button>
      </div>
      {!data || !active.length ? (
        <output className="rounded-card bg-surface-sunken p-4">
          {feed === 'offline'
            ? 'You’re offline. Reconnect to check current jobs.'
            : data
              ? 'These listings are out of date. Check Himalayas for current openings.'
              : 'Listings are unavailable. Try again or browse the company sites above.'}
        </output>
      ) : (
        <>
          <p className="text-sm text-ink-muted">
            {data.partial && 'Only part of the feed was available. '}
            {now - data.updated >= DAY && 'This list is over a day old. '}
            This is a selection of remote jobs open to India. Confirm eligibility on the posting before applying.
          </p>
          {jobs.length ? (
            <JobResults key={revision ?? filters.role} result={{ status: 'ready', jobs }} />
          ) : (
            <div className="rounded-card border border-line-subtle bg-surface p-4">
              <output className="block font-semibold">
                {anywhere
                  ? 'No matching posts mention this location.'
                  : 'No matches in the current India remote listings.'}
              </output>
              {anywhere > 0 && clearLocation ? (
                <Button variant="secondary" onPress={clearLocation}>
                  Show {anywhere} across India
                </Button>
              ) : (
                <p className="mt-2 text-sm text-ink-muted">
                  Try a shorter title, a core skill or fewer filters. You can also search the company career sites
                  above.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
