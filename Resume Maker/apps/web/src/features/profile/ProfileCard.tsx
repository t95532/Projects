import type { Basics } from '@applymate/resume-schema';

export function ProfileCard({ basics }: { basics: Basics }) {
  const name = basics.fullName.trim();
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
  const place = [basics.location?.city, basics.location?.region, basics.location?.country].filter(Boolean).join(', ');
  const links = basics.links.filter((link) => link.url.trim());
  return (
    <aside aria-label="Profile preview" className="min-w-0">
      <div className="space-y-5 lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-2xl border border-line-subtle bg-surface">
          <div className="bg-linear-to-br from-[#fcf7f4] via-[#f6e8f0] to-[#eae4fa] p-5">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase">Contact preview</p>
            <div className="mt-4 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-xl font-semibold text-on-primary"
              >
                {initials || (
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21a8 8 0 0 1 16 0" />
                  </svg>
                )}
              </span>
              <div className="min-w-0 wrap-anywhere">
                <p className="text-xl font-semibold text-ink">{name || 'Your name'}</p>
                {place && <p className="text-sm text-ink-muted">{place}</p>}
              </div>
            </div>
          </div>
          <div className="space-y-2 p-5 text-sm wrap-anywhere">
            {basics.email && <p>{basics.email}</p>}
            {basics.phone && <p>{basics.phone}</p>}
            {!basics.email && !basics.phone && (
              <p className="text-ink-muted">Add an email or phone number so employers can reach you.</p>
            )}
            {links.length > 0 && (
              <ul className="space-y-2 border-t border-line-subtle pt-3">
                {links.map((link) => (
                  <li key={link.id}>
                    <strong>{link.label || 'Link'}</strong>
                    <p className="text-ink-muted">{link.url}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="px-2 text-sm leading-relaxed text-ink-muted">
          <h2 className="mb-2 font-semibold text-ink">Using your profile</h2>When you create a resume, select “Copy my
          details from My profile”. Each copy is independent. Later changes here leave existing resumes unchanged.
        </div>
      </div>
    </aside>
  );
}
