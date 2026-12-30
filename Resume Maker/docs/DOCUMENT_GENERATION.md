# ProgressMiles — Document Generation

| | |
|---|---|
| Last updated | 2026-11-25 (Phase 5) |
| Related | [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) TD-004, TD-007, TD-022, TD-023 · [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |

## 1. Pipeline

```
ResumeDocument ──buildLayout(template)──▶ Layout IR ──┬─▶ render-pdf  (pdfmake)  ──▶ PDF bytes
  (validated data)    layout-engine                    └─▶ render-docx (docx)     ──▶ DOCX bytes
```

- **One layout, two renderers.** Templates produce a renderer-independent Layout IR (`packages/layout-engine/src/ir.ts`). Every IR feature is implemented by both renderers, so the PDF and the Word file always have the same content and structure (TD-004).
- **Templates are themes** of two builders, `singleColumn` and `twoColumn` (TD-023): 14 templates, 3 of them ATS-safe.
- **Fonts.** The PDF embeds Carlito and Caladea (SIL OFL), which are metric-compatible with Calibri and Cambria; the DOCX names Calibri and Cambria, so line breaks match closely (TD-007). Body text always uses Carlito/Calibri: Caladea lacks characters such as ₹.

## 2. Where it runs

| Where | What | Notes |
|---|---|---|
| Browser, Web Worker (`renderWorker.ts`) | Preview, PDF and Word downloads, template thumbnails | pdfmake browser build with URL access denied; fonts fetched from the same origin, only the families a template uses. Requests run **one at a time**; a new preview request cancels older queued preview requests (`renderProtocol.enqueue`), so fast typing never builds a backlog. Downloads are never cancelled. |
| Browser, main thread (`PdfPages.tsx`) | Drawing preview pages | pdf.js with its own worker; draws are serialised; a document is destroyed only after its own render finishes. |
| Node (`render-pdf/node`) | Tests and tooling | Same renderers; URL and local file access denied. |

Nothing is uploaded: every document is created on the user's device.

## 3. Guarantees and how they are tested

| Guarantee | Test |
|---|---|
| Every line of content is present as selectable (PDF) and editable (DOCX) text | `tests/documents/export.test.ts`: 14 templates × 3 fixtures |
| No text outside the margins; no overlapping text; no bullet split across pages; no blank pages | same |
| Real links (PDF annotations, DOCX hyperlinks); only `https:`, `http:`, `mailto:` | same; `layout-engine/partials.test.ts` |
| Embedded fonts, PDF metadata; DOCX heading styles based on Word headings, real numbering, keep-with-next; ATS templates use no tables | same |
| Page size, margins and text size follow the user's settings | `tests/documents/variants.test.ts`: 14 templates × smallest text/A4/narrow and largest text/US Letter/wide (112 checks) |
| The look does not change unintentionally | `tests/documents/visual.test.ts`: page 1 of every template compared with reference images in `tests/documents/golden/` (≤ 0.5% of pixels may differ; diff images in `__output__/visual/`). After an intended change: `pnpm test:golden`, then review the images before committing. |
| Text colours readable (≥ 4.5:1), ATS templates single-flow, body font coverage | `layout-engine/templates.test.ts` |
| The preview is the real PDF; downloads are real files | `e2e/preview.spec.ts` (canvas from pdf.js, `%PDF-` and `PK` signatures) |

## 4. Performance (measured 2026-11-25, Node 24, the 8 GB development machine)

Warm render, worst case over the three fixtures (`tests/documents/__output__/report.json`):

| | Worst template | Time |
|---|---|---|
| PDF | Minimal (long fixture) | 710 ms |
| DOCX | ATS Standard | 107 ms |

The test budget is 2 s per PDF and 1 s per DOCX. In the browser, the first preview of a session also downloads pdfmake, pdf.js and the fonts (several MB, cached afterwards).

## 5. File names

`<Full name> – Resume.pdf` / `.docx` (the resume name if the full name is empty). Characters not allowed in Windows or macOS file names are removed.

## 6. Known limitations

| ID | Limitation | Status |
|---|---|---|
| R8 | pdfmake cannot produce tagged PDF (PDF/UA). | Text remains selectable; the preview has an Outline (text) view. |
| R10 | DOCX files verified in Microsoft Word 16 on 2026-12-29: 42 of 42 opened, page counts equal to the PDFs (`pnpm verify:word`). | Resolved; run again before release. |
| — | The PDF fonts have no Hindi, Tamil, Telugu, Chinese or Arabic letters, no emoji and few symbols: the PDF prints boxes, which can overlap other text (found 2026-12-29). Word shows them, using the reader's own fonts. The editor now warns (`pdf-characters` in checks.ts, once per section). Names and headings in the serif templates use Caladea, which also lacks ₹, Greek and Cyrillic: since 2026-12-30 all of them switch to Carlito/Calibri when one needs such a character. | Warned; adding fonts is an owner decision |
| — | In two-column templates Word can leave a job title at the foot of a page with its bullet points on the next (seen in Professional Two-Column, long resume). The PDF keeps them together. Word ignores "keep with next" inside a table row. Tried 2026-12-29: one table row per entry keeps them together, but added gaps (3 pages became 4) and faint lines in the sidebar, and with a right-hand sidebar the sidebar text would fall in the middle of the main text for software that reads the file in order. | Cosmetic, accepted: the cure is worse |
| — | Visual regression for DOCX needs LibreOffice and is planned for CI only; not set up. | Open |
| — | Reference images were created on Windows; anti-aliasing may differ on Linux CI. The tolerance allows small differences; if CI differs more, Linux references will be needed. | Watch on the first CI run |
| — | A long, centred contact line can wrap a URL at a hyphen (seen in ATS Classic). Text and links remain correct. | Cosmetic; Phase 8 polish |
