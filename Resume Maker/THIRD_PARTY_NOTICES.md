# Third-Party Notices

ProgressMiles includes or depends on the following third-party software and assets. Generated from `pnpm licenses list --prod` on 2026-11-22. Development-only tools (TypeScript, Vite, Vitest, Playwright, oxlint, Prettier, pdf.js, mammoth and others) are not shipped to users and are not listed here.

## Fonts (embedded in generated PDFs)

| Font | Licence | Source | Licence file |
|---|---|---|---|
| Carlito | SIL Open Font License 1.1 | google/fonts (`ofl/carlito`) | `packages/render-pdf/fonts/Carlito-OFL.txt` |
| Caladea | SIL Open Font License 1.1 | google/fonts (`ofl/caladea`) | `packages/render-pdf/fonts/Caladea-OFL.txt` |

The fonts are shipped with the web app for PDF generation; their licences are served alongside at `/licenses/Carlito-OFL.txt` and `/licenses/Caladea-OFL.txt` (copies in `apps/web/public/licenses`).

## Runtime JavaScript dependencies

| Licence | Packages |
|---|---|
| MIT | zod, react, react-dom, scheduler, react-router, @remix-run/route-pattern, cookie-es, pdfmake, @pdfmake/svg-to-pdfkit, pdfkit, fontkit, linebreak, unicode-properties, unicode-trie, restructure, dfa, brotli, png-js, base64-js, @noble/hashes, @noble/ciphers, docx, xmldoc, nanoid, fflate, clsx, aria-hidden, client-only, use-sync-external-store, csstype |
| Apache-2.0 | pdfjs-dist (PDF preview), dexie, fake-indexeddb (temporary mode only), react-aria, react-aria-components, react-stately, @react-types/shared, @internationalized/date, @internationalized/number, @internationalized/string, @swc/helpers |
| BlueOak-1.0.0 | sax |
| 0BSD | tslib |

All licences above are permissive and allow commercial use. Their notices must be kept in redistributed builds; full licence texts are included in each package under `node_modules/<package>/LICENSE`. Re-generate this file whenever runtime dependencies change: `pnpm licenses list --prod`.
