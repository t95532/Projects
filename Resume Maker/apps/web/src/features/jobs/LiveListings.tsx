import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { JobResults } from './JobResults.tsx';
import { asJob, available, DAY, matches, snapshot, type Snapshot } from './openings.ts';

export type Filters = { role: string; location: string; level: string };
export const emptyFilters = { role: '', location: '', level: '' };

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
        const response = await fetch(import.meta.env.BASE_URL + 'jobs/openings.json', {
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

export function LiveListings({ filters }: { filters: Filters }) {
  const [attempt, reload] = useState(0);
  return <ListingPanel key={attempt} filters={filters} retry={() => reload((n) => n + 1)} />;
}
function ListingPanel({ filters, retry }: { filters: Filters; retry: () => void }) {
  const { feed, now } = useOpenings();
  if (feed === 'loading')
    return (
      <div className="py-4">
        <JobResults result={{ status: 'loading' }} />
      </div>
    );
  const data = typeof feed === 'object' ? feed : null;
  const active = data ? available(data, now) : [];
  const jobs = active.filter((j) => matches(j, filters.role, filters.location, filters.level)).map(asJob);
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
            Check eligibility and availability on the posting. Opening a job does not submit an application.
          </p>
          <JobResults key={JSON.stringify([filters, data.updated, active.length])} result={{ status: 'ready', jobs }} />
        </>
      )}
    </section>
  );
}
