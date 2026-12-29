# ProgressMiles — Design System

| | |
|---|---|
| Status | ApplyMate Studio foundation (UI-02) |
| Last updated | 2026-12-11 |
| Source of truth | `apps/web/src/styles/tokens.css` (tokens) · `apps/web/src/components/ui/` (components) |

## 1. Principles

- **Calm and professional.** The user's resume is the hero, so the UI stays quiet.
- **Accessible by construction.** Interactive primitives come from React Aria. The contrast of every token pair is unit-tested.
- **Status is never colour alone.** Every status shows an icon and text, plus a visually hidden label.
- **Private.** System fonts only, and no third-party assets or requests.

## 2. Tokens

All tokens are CSS custom properties in Tailwind v4's `@theme`. Each one generates utilities, for example `bg-primary` and `text-ink-muted`.

### Colour

| Token | Value | Use | Verified contrast |
|---|---|---|---|
| `canvas` | #ffffff | Page background | — |
| `surface` | #f8f6f8 | Cards, panels | — |
| `surface-sunken` | #efecef | Wells, hover backgrounds | — |
| `ink` | #211a22 | Primary text | ≥ 4.5:1 on all surfaces |
| `ink-muted` | #564c57 | Secondary text | ≥ 4.5:1 on all surfaces |
| `line-subtle` | #e4dfe3 | **Decorative** dividers only | n/a |
| `line-strong` | #80727c | Form control borders | ≥ 3:1 (WCAG 1.4.11) |
| `primary` | #9d426b | Links, primary actions | ≥ 4.5:1 on canvas |
| `primary-hover` | #813455 | Hover/pressed | White text ≥ 4.5:1 |
| `primary-subtle` | #faeff4 | Selected navigation and hover surfaces | Primary text ≥ 4.5:1 |
| `on-primary` | #ffffff | Text on primary | ≥ 4.5:1 |
| `focus` | #9d426b | Focus ring | ≥ 3:1 |
| `info` / `info-subtle` | #405678 / #eef2f8 | Informational notices | ≥ 4.5:1 |
| `success` / `warning` / `danger` | #15803d / #a16207 / #b91c1c | Status text and icons | ≥ 4.5:1 on canvas and on their `-subtle` backgrounds |

Pairs are enforced by `apps/web/src/styles/tokens.test.ts`, which parses `tokens.css`. Adding a colour pair to the UI means adding it to that test.

### Typography

- **Family:** system UI stack ("Segoe UI", system-ui, -apple-system, Roboto, …).
- **Scale:** Tailwind defaults.

| Element | Size and weight |
|---|---|
| Page h1 | `text-page`, fluid 24–32 px, semibold |
| Section h2 | `text-xl`, semibold |
| Body | `text-base` |
| Supporting text | `text-sm`, using `ink-muted` |

Line length is limited with `max-w-prose` for paragraphs.

### Spacing, shape and layout

- **Spacing:** Tailwind's 4 px scale.
- **Page container:** `max-w-5xl`, padding `px-4` / `sm:px-6`.
- **Corner radius:** `--radius-control` (0.5 rem) for inputs and buttons; `--radius-card` (0.75 rem) for cards and notices.

### Focus

- `:focus-visible` shows a 3 px solid outline in `focus` colour with a 2 px offset (WCAG 2.4.7 and 2.4.13).
- Elements with `tabindex="-1"` (route headings, `<main>`) receive focus only programmatically. They are not interactive and show no ring.

### Motion

- `prefers-reduced-motion: reduce` reduces all animations and transitions to effectively zero.

## 3. Components (implemented)

| Component | File | Notes |
|---|---|---|
| `Button` | `components/ui/Button.tsx` | React Aria `Button`; variants `primary`, `secondary`, `ghost`; minimum height 44 px (exceeds WCAG 2.5.8) |
| `ButtonLink` | `components/ui/Button.tsx` | React Aria `Link` styled as a button; client-side routing |
| `Notice` | `components/ui/Notice.tsx` | Static inline message: tone icon, visually hidden tone label, title and body |
| `EmptyState` | `components/ui/EmptyState.tsx` | Explains an empty area and offers next actions; configurable heading level |
| `Page` | `components/Page.tsx` | One h1 per route; sets `document.title`; focus target after navigation |
| `AppShell` | `app/AppShell.tsx` | Skip link, banner, main navigation (`aria-current`), main, footer, route announcer |

## 4. Components added in milestone 2

| Component | File | Notes |
|---|---|---|
| `TextField` (input / `multiline` textarea) | `components/ui/TextField.tsx` | Label, "(required)" text marker, description and error wired via React Aria; native validation with custom messages (string or function of the validity state) |
| `SelectField`, `ComboBoxField` | `components/ui/SelectField.tsx` | Listbox pattern (type-ahead) and combobox pattern (filtering, "No matches"); 44 px options |
| `Checkbox`, `Switch` | `components/ui/Checkbox.tsx` | Whole label clickable; checkbox error shown and described **only while invalid**; switch shows On/Off text |
| `Dialog` | `components/ui/Dialog.tsx` | Modal: focus trap, Escape, focus restore, inert background |
| `ConfirmDialog` | `components/ui/Dialog.tsx` | `alertdialog`; Cancel focused first; async confirm with pending state; on failure stays open with `role="alert"` error |
| `MenuButton`, `Tabs`, `Tooltip` | `components/ui/Overlay.tsx` | Menu with full label in its accessible name; tabs with arrow keys; tooltip on hover **and** focus, Escape to dismiss |
| `notify()` + `ToastRegion` | `components/ui/Toast.tsx` | Wraps React Aria's UNSTABLE toast API; success/info dismiss after 8 s, errors persist |
| `Spinner`, `Skeleton` | `components/ui/Spinner.tsx` | Named progressbar; decorative skeleton inside an `aria-busy` container; stops animating under reduced motion |
| `Button` (`isPending`, `danger`) | `components/ui/Button.tsx` | Pending keeps focus, blocks presses and shows a named spinner |

All components are demonstrated at `/design-system` in development and E2E builds.

### Form pattern

- Use React Aria `<Form>` (native validation).
- On submit, invalid fields show their error and the first invalid field receives focus.
- Errors clear as soon as the user fixes the value.
- Always give a specific `errorMessage`.

## 5. Patterns

- **Route change:**
  - Focus moves to the new page's h1.
  - The page title is announced through a polite live region.
  - The page scrolls to the top.
  - The initial load keeps the browser's default focus.
- **Empty states:** say what will appear and what to do. Never fake content.
- **Honest previews:** features that don't exist yet are described as not available. They are never simulated.
