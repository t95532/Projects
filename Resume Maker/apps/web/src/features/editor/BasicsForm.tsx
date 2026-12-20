import { newId, type Basics, type ResumeDocument } from '@applymate/resume-schema';
import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button.tsx';
import { icons } from '../../components/ui/IconButton.tsx';
import type { Edit } from './context.ts';
import { optional } from './docOps.ts';
import { EditorTextField } from './fields.tsx';
import { ItemList } from './ItemList.tsx';

type Location = NonNullable<Basics['location']>;
type Link = Basics['links'][number];

/** Drops the location object when every part is blank. */
function withLocation(b: Basics, part: keyof Location, value: string): Basics {
  const next: Location = { ...b.location, [part]: optional(value) };
  const empty = !next.city && !next.region && !next.country;
  return { ...b, location: empty ? undefined : next };
}

export function BasicsForm({
  basics,
  edit,
  personalOnly = false,
}: {
  basics: Basics;
  edit: Edit<ResumeDocument>;
  personalOnly?: boolean;
}) {
  const set: Edit<Basics> = (meta, fn) => edit(meta, (d) => ({ ...d, basics: fn(d.basics) }));
  const p = ['basics'];
  const hasExtra = Boolean(basics.dateOfBirth || basics.nationality || basics.declaration);
  const [showExtra, setShowExtra] = useState(hasExtra);
  const extraId = useId();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={personalOnly ? 'sm:col-span-2' : 'min-w-0'}>
          <EditorTextField
            path={[...p, 'fullName']}
            label="Full name"
            isRequired
            autoComplete="name"
            value={basics.fullName}
            max={100}
            onChange={(v, m) => set(m, (b) => ({ ...b, fullName: v }))}
          />
        </div>
        {!personalOnly && (
          <EditorTextField
            path={[...p, 'headline']}
            label="Headline (optional)"
            description="For example: Data Analyst | SQL, Python, Power BI"
            value={basics.headline}
            max={200}
            onChange={(v, m) => set(m, (b) => ({ ...b, headline: optional(v) }))}
          />
        )}
        <EditorTextField
          path={[...p, 'email']}
          label="Email"
          type="email"
          autoComplete="email"
          value={basics.email}
          max={254}
          onChange={(v, m) => set(m, (b) => ({ ...b, email: optional(v.trim()) }))}
        />
        <EditorTextField
          path={[...p, 'phone']}
          label="Phone"
          type="tel"
          autoComplete="tel"
          description="Include the country code if you apply abroad, for example +91 98765 43210."
          value={basics.phone}
          max={40}
          onChange={(v, m) => set(m, (b) => ({ ...b, phone: optional(v) }))}
        />
      </div>

      <fieldset className="flex min-w-0 flex-col gap-3 border-t border-line-subtle pt-4">
        <legend className="pr-3 text-base font-semibold text-ink">Location (optional)</legend>
        <p className="-mt-1 text-sm text-ink-muted">
          City and country are usually enough. Never include your full address.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <EditorTextField
            path={[...p, 'location', 'city']}
            label="City"
            autoComplete="address-level2"
            value={basics.location?.city}
            max={100}
            onChange={(v, m) => set(m, (b) => withLocation(b, 'city', v))}
          />
          <EditorTextField
            path={[...p, 'location', 'region']}
            label="State or region"
            autoComplete="address-level1"
            value={basics.location?.region}
            max={100}
            onChange={(v, m) => set(m, (b) => withLocation(b, 'region', v))}
          />
          <EditorTextField
            path={[...p, 'location', 'country']}
            label="Country"
            autoComplete="country-name"
            value={basics.location?.country}
            max={100}
            onChange={(v, m) => set(m, (b) => withLocation(b, 'country', v))}
          />
        </div>
      </fieldset>

      <section aria-labelledby={`${extraId}-links`} className="flex flex-col gap-3 border-t border-line-subtle pt-4">
        <h3 id={`${extraId}-links`} className="text-base font-semibold text-ink">
          Links (optional)
        </h3>
        <p className="-mt-2 text-sm text-ink-muted">LinkedIn, GitHub, portfolio. Up to 10.</p>
        <ItemList<Link>
          path={p}
          segment="links"
          items={basics.links}
          noun="link"
          firstField="label"
          max={10}
          describe={(l) => l.label}
          create={() => ({ id: newId(), label: '', url: '' })}
          edit={(m, fn) => set(m, (b) => ({ ...b, links: fn(b.links) }))}
        >
          {(link, { path: lp, update }) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <EditorTextField
                path={[...lp, 'label']}
                label="Label"
                description="For example: LinkedIn"
                value={link.label}
                max={60}
                onChange={(v, m) => update(m, (l) => ({ ...l, label: v }))}
              />
              {/* The URL field's path is the link's own path: that is where the unsafe-link check points. */}
              <EditorTextField
                path={lp}
                label="Web address"
                description="Starts with https://"
                type="url"
                value={link.url}
                max={2048}
                onChange={(v, m) => update(m, (l) => ({ ...l, url: v.trim() }))}
              />
            </div>
          )}
        </ItemList>
      </section>

      {personalOnly ? null : (
        <div className="flex flex-col gap-4">
          <Button
            variant="ghost"
            className="self-start"
            aria-expanded={showExtra}
            aria-controls={`${extraId}-extra`}
            onPress={() => setShowExtra((v) => !v)}
          >
            {showExtra ? icons.chevronDown : icons.chevronRight}
            More personal details (optional)
          </Button>
          <div id={`${extraId}-extra`} hidden={!showExtra} className="flex flex-col gap-4">
            <p className="text-sm text-ink-muted">
              Only add these where they are customary for the jobs you apply to. Many countries advise against including
              your date of birth.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <EditorTextField
                path={[...p, 'dateOfBirth']}
                label="Date of birth"
                value={basics.dateOfBirth}
                max={40}
                onChange={(v, m) => set(m, (b) => ({ ...b, dateOfBirth: optional(v) }))}
              />
              <EditorTextField
                path={[...p, 'nationality']}
                label="Nationality"
                value={basics.nationality}
                max={60}
                onChange={(v, m) => set(m, (b) => ({ ...b, nationality: optional(v) }))}
              />
            </div>
            <EditorTextField
              path={[...p, 'declaration']}
              label="Declaration"
              description="For example: I hereby declare that the information above is true to the best of my knowledge."
              multiline
              rows={3}
              value={basics.declaration}
              max={1000}
              onChange={(v, m) => set(m, (b) => ({ ...b, declaration: optional(v) }))}
            />
          </div>
        </div>
      )}
    </div>
  );
}
