# ApplyMate AI — Accessibility Guidelines

| | |
|---|---|
| Target | **WCAG 2.2 Level AA** (release requirement) |
| Last updated | 2026-11-21 |
| Related | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) · [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |

## 1. Rules for every screen and component

**Structure**

- One `h1` per route, set by `<Page>`. Headings follow the outline without skipping levels.
- Landmarks: banner, `nav aria-label="Main"`, `main#main`, contentinfo. The notifications region has its own label.
- Every route sets a descriptive `document.title`.

**Keyboard**

- Everything is operable by keyboard. Interactive primitives come from React Aria, so they are not hand-rolled.
- Tab order follows the visual order. No positive `tabindex`.
- The skip link is the first focusable element.

**Focus**

- Every keyboard focus shows a 3 px solid ring with a 2 px offset (WCAG 2.4.7, 2.4.13).
- After client-side navigation, focus moves to the page's h1 and the title is announced politely. The initial load keeps the browser's default focus.
- Dialogs trap focus, focus the first control on open (**Cancel** for destructive confirmations), close with Escape and restore focus to the trigger.
- On an invalid submit, focus moves to the first invalid field.

**Forms**

- Every control has a visible label. Required fields are marked in text ("(required)"), not with colour or an asterisk alone.
- Descriptions and errors are linked through `aria-describedby`. Invalid fields carry `aria-invalid`.
- Error messages say how to fix the problem ("Enter an email like name@example.com.").

**Status and colour**

- Colour is never the only signal. Status always combines an icon, visually hidden text ("Error:", "Success:") and visible text.
- Contrast is ≥ 4.5:1 for text and ≥ 3:1 for UI boundaries and focus indicators. It is enforced by `tokens.test.ts`, and by axe in real browsers.

**Notifications**

- Toasts are announced and live in an F6-reachable landmark. Timers pause on hover and focus.
- **Errors never auto-dismiss** (WCAG 2.2.1). Success and info messages dismiss after 8 s.

**Target size**

- Interactive targets are at least 44 × 44 px, which exceeds WCAG 2.5.8 (24 px).

**Motion**

- `prefers-reduced-motion: reduce` cuts all animation and transitions. Spinners stop rotating.

**Reflow and zoom**

- No horizontal scrolling at 320 CSS px wide (WCAG 1.4.10).
- Text can be zoomed to 200% without loss.

**Hover and focus content**

- Tooltips appear on focus as well as hover, can be dismissed with Escape, and never hold essential information (WCAG 1.4.13).

**Label in name**

- A visible label is contained in the accessible name, for example "Actions" → "Actions for Data Analyst – Flipkart" (WCAG 2.5.3).

**Documents (later phases)**

- The PDF preview is paired with a semantic Outline view.
- Generated DOCX files use real heading styles and list numbering.

## 2. Testing

| Layer | What | Tool |
|---|---|---|
| Unit | Token contrast pairs | Vitest (`tokens.test.ts`) |
| Component | axe in default, error and open-dialog states; focus order and restoration; `aria-describedby` wiring | Vitest + Testing Library + axe-core (jsdom; contrast excluded) |
| Browser | axe WCAG 2.0/2.1/2.2 A and AA **including contrast**; reflow; keyboard journeys; reduced motion; focus visibility | Playwright + @axe-core/playwright: Chromium, Firefox, WebKit; desktop, tablet and mobile viewports |
| Manual | See checklist below | Real assistive technology and devices |

**Automated checks are not sufficient on their own.** The manual checklist runs before every release and after any major UI change.

### Manual checklist (per release)

- [ ] Keyboard only, in Chrome, Firefox and Safari (macOS), completing every journey: skip link, navigation, forms, dialogs, menus, notifications.
- [ ] NVDA + Firefox and NVDA + Chrome (Windows): page titles, headings list, form labels and errors, dialog announcements, live announcements. Includes the Select trigger (see R11).
- [ ] VoiceOver + Safari (macOS), and VoiceOver on iOS with a **real iPhone**.
- [ ] TalkBack + Chrome on a **real Android phone**.
- [ ] Browser zoom at 200% and 400% (desktop); text-only zoom; 320 px width.
- [ ] Windows High Contrast / `forced-colors` mode: focus rings and borders remain visible.
- [ ] `prefers-reduced-motion`: no animation.
- [ ] Touch: all actions are reachable without hover.

## 3. Known limitations

| ID | Limitation | Mitigation |
|---|---|---|
| R11 | **Firefox crashes when axe-core computes the accessible name of the React Aria Select trigger.** It reproduces in the form error state and happened once without errors. Isolated to axe's `button-name` rule on that element. | Axe scans of pages with a Select (the showcase, the form error state, the populated library with its Sort control) are marked `fixme` in Firefox only. They pass in Chromium and WebKit, and Firefox functional tests pass. **Manual NVDA + Firefox check of the Select is required** to rule out user impact. Re-test when axe-core, Firefox or React Aria update. |
| — | Playwright's WebKit (Windows/Linux) does not Tab to links, mirroring Safari's default. Safari users use Option+Tab on macOS. | Link keyboard paths are verified in Chromium and Firefox. Safari is covered in the manual checklist. |
| R15 | React Aria's live announcer leaves transient `role="img"` nodes that point at already-announced notifications, for about 7 s. axe reports them as `role-img-alt`. | Excluded from axe scans (`[data-live-announcer]`), with the reason documented. The nodes are visually hidden and removed automatically. Re-check on React Aria updates. |
| — | React Aria toasts are `UNSTABLE_` in v1.22. | Wrapped in one file (`Toast.tsx`). Behaviour is covered by tests. |
| R8 | pdfmake cannot produce tagged PDF (PDF/UA). | Text remains extractable. Outline view in the preview (Phase 4). |
