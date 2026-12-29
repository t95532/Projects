# ProgressMiles — Manual release checklist

These checks need a person, real software or real devices; automated tests cannot stand in for them. All of them must be done before release (TESTING_STRATEGY.md §4). Tick each box and note the date, device and anything that went wrong; report problems and they will be fixed with a regression test.

Allow about 3 hours in total. Start the app with `pnpm dev` and open http://localhost:5173, or use the release build once Phase 9 provides one.

## 1. Microsoft Word (R10, about 20 minutes)

Done by script on 2026-12-29: all 42 files opened in Word and every page count matched. A person still opens three of them.

- [x] Open Microsoft Word once by hand and close any first-run, sign-in or activation dialog.
- [x] In a terminal in the `Resume Maker` folder, run `pnpm test:docs`, then `pnpm verify:word`.
- [x] The script reports every file as opened. Page counts match the PDF, or differ by at most one page.
- [ ] Open three of the files from `tests/documents/__output__` in Word yourself (one ATS-safe template, one two-column template, the long resume). Check:
  - [ ] no "Word found unreadable content" or repair message;
  - [ ] headings look like headings, and bullet points are real bullets;
  - [ ] links open;
  - [ ] margins and page breaks look right; no line is cut off.

## 2. Keyboard only (about 20 minutes)

Unplug or ignore the mouse. Use Tab, Shift+Tab, Enter, Space, the arrow keys and Escape.

- [ ] On the first Tab, "Skip to main content" appears and works.
- [ ] Create a resume, fill in your name, email, one job with two bullet points, and a skill, all without the mouse.
- [ ] Reorder a section with its Move up / Move down buttons; focus stays on the button.
- [ ] Undo and redo with Ctrl+Z and Ctrl+Shift+Z.
- [ ] Open "Choose a template…", pick one, close it with Escape; focus returns to the button.
- [ ] Download a PDF and a Word file.
- [ ] Import a resume file (the file picker opens with Enter).
- [ ] You can always see where the focus is (a clear outline).

## 3. Screen reader: NVDA with Chrome (about 45 minutes)

Install NVDA (free, nvaccess.org). The full checklist is in ACCESSIBILITY_GUIDELINES.md §2; the essentials:

- [ ] Each page announces its title and one main heading.
- [ ] Every form field announces its label, whether it is required, and its error when there is one.
- [ ] Results are announced without moving focus: "Check now", "Check my files for…", Job match, undo and redo, moves. "Saved" is silent on purpose (it changes while you type); you can read it in the page, and a failed save is announced.
- [ ] Dialogs announce their title; focus stays inside until closed.
- [ ] The ATS check and Job match results can be read item by item.
- [ ] The import review dialog reads what was found and what to check.

## 4. Real phones and tablets (about 30 minutes)

On the same Wi-Fi as the computer, or with the release build once it is online.

- [ ] iPhone (Safari): create a resume, type, close the tab straight away, reopen: the text is there (this was a real bug, fixed in Phase 8).
- [ ] Android phone (Chrome): same steps.
- [ ] A tablet: the preview opens in a full-screen dialog and downloads work.
- [ ] Turning the device sideways and back keeps your place and your text.
- [ ] Text is readable without zooming; buttons are easy to tap.
- [ ] **Optional intro (2026-12-19):** in a private window, open the home page on an iPhone (Safari), an Android phone and a Mac with Safari if you have one. The page stays usable without a dialog. Tap “How it works · 1:30” and confirm the video plays without sound; the captions can be read (or after tapping full screen); "Skip intro" closes it and it does not open again; "How it works · 1:30" plays it again. Playwright's WebKit on Windows cannot play video, so Safari playback is checked only here. Check chapter seeking, the simulated Applied ending and MP4 playback on older iPhones.
- [ ] Android phone (Chrome): scroll to the bottom of the editor, tap "Show preview and download": the preview appears and both downloads work (two real bugs reported on 2026-12-04: the button could not be found, then "a.toHex is not a function" on an older Chrome). If possible, also on a phone whose Chrome has not been updated recently.
- [ ] **The oldest supported phones (N9):** if you can borrow one, an iPhone on iOS 16.4 to 17.3 (Settings → General → About → iOS Version) and an Android phone with Chrome 111 to 118 (Chrome → Settings → About Chrome). On each: create a resume, type your name and a summary, open the preview (it shows 1 page), download the PDF and the Word file, choose "Check now" in the ATS check, paste a short job ad into Job match, and import the PDF you just downloaded from the Resumes page. Nothing shows "could not be created" or "is not a function". Write down the exact versions in the sign-off table. (An automated test removes every newer built-in from a current Chrome and runs the same journey, `e2e/oldest-browser.spec.ts`; it found and fixed a gap that broke the preview, ATS check and PDF import on iOS before 17.4. A real phone also checks the look, which the test cannot.)

## 5. Firefox (R11, R16, about 30 minutes plus fixes)

Firefox testing was set aside during development so it would not block other work. Before release:

- [x] Run `pnpm test:e2e:firefox`. Every test must pass; failures are fixed or recorded with the reason. (2026-12-29: GitHub runs 52462437456 and 52493574044, 108 passed, 11 skipped for the reasons in TESTING_STRATEGY.md. Repeat on the release version.)
- [ ] With NVDA and Firefox, repeat the essentials of section 3 on the editor, the library and My profile (the automated accessibility scan crashes Firefox on these pages, R11).
- [ ] **Intro video (2026-12-17):** in a private window, the home page stays unobstructed. Open the intro using its button and confirm the video plays without sound; Skip closes it. (Playwright's Firefox crashes when it loads the video on GitHub's machines, so the automated Firefox tests block the file and check only the written steps.)

## 6. Printing and PDF viewers (about 15 minutes)

- [ ] Print one PDF on paper: margins, fonts and page breaks are right.
- [ ] Open the PDFs in Adobe Acrobat Reader and in a browser: same result, links work.

## 7. Production security policy and headers (mandatory, about 15 minutes)

In place since Phase 9 milestone 1 (SECURITY.md §3): every browser test runs under the policy and an automated test checks the headers on the served build. The live site is served differently (Cloudflare headers file; on the GitHub Pages test site the policy is inside the page), so a person confirms it there before release.

- [ ] On the deployed site, open the browser's developer tools (Network tab), reload, select the page: the response has `Content-Security-Policy` and the other headers listed in SECURITY.md §3, with the reviewed values.
- [ ] With the Console open, do a full journey (create, type, preview, "Check now", import a file, download PDF and Word, back up and restore): no "Refused to … Content Security Policy" message appears.
- [ ] Each header has been reviewed against SECURITY.md §3 and the review is noted below.
- [ ] Opening an app address directly (for example /resumes) opens the app, and after one visit the app opens and makes a PDF with the network off (DEPLOYMENT.md, "After each production deployment").

## Record

| Section | Date | Device / software | Result | Notes |
|---|---|---|---|---|
| 1 Word (script) | 2026-12-29 | Word 16, Windows 11 | Passed: 42 of 42 opened, 42 of 42 page counts match | Links, headings and bullets counted in every file. Three long resumes compared by eye with our PDFs, from Word's own PDF export: margins, fonts and breaks right. Minor: in Professional Two-Column, Word left a job title at the foot of page 1 with its bullet points on page 2. Still to do: a person opens three files and tries the links |
| 2 Keyboard (script) | 2026-12-29 | progressmiles.pages.dev (341e790), Chromium, 1280 × 800 | Passed | Real key presses only: skip link, create, name, email, a job with two bullet points, a skill, undo and redo, reorder, choose a template and Escape, PDF and Word downloads, import. Every stop passed on the way had a visible outline and was on screen (177 key presses). Still to do: a person repeats it, also in Safari |
| 3 Screen reader (pre-check by script, no NVDA) | 2026-12-29 | progressmiles.pages.dev (341e790), Chromium | One gap, fixed in the code | Checked what the browser passes to a screen reader: titles, one main heading per page, names on every control, required and invalid fields with their messages, dialog names and focus. Gap: "Check now", "Check my files for…" and Job match results were not announced. Still to do: a person listens with NVDA |
| 4 Devices | | | | |
| 5 Firefox (automated tests) | 2026-12-29 | Playwright Firefox, GitHub | Passed: 108, 11 skipped | Still to do: NVDA with Firefox; the intro video |
| 6 Printing | | | | |
| 7 Security policy (script) | 2026-12-29 | progressmiles.pages.dev (309afec), Chromium | Passed | Headers equal securityHeaders.ts plus the two visit-counting addresses and HSTS. Create, preview, "Check now", import, PDF, Word, backup, restore, and offline reopen with a PDF all worked; no policy message in the console. Visit counting was blocked during the check. Still to do: a person confirms before release |


## Brand Identity and Domain Finalization (M5 pre-deployment gate)

- [ ] Document brand shortlist, competitor and trademark screening, domain availability and renewal costs, and social/extension-store name checks.
- [x] Owner approves the final brand: ProgressMiles (2026-12-29).
- [x] Owner approves the website address: progressmiles.pages.dev for now (2026-12-29). A move to an own domain needs a new decision, and users must move their resumes with a backup.
- [ ] Obtain legal advice where needed (name, privacy policy, terms).
- [ ] If renamed, verify consistent branding, metadata, documentation and regression tests; preserve resume data and backup compatibility.
- [x] Verify backup/restore across website origins. (2026-12-29, by script: GitHub Pages to Cloudflare in Chromium and back in WebKit, as copies and as "Replace everything". Profile, settings and an example resume came through unchanged, and the restored resume made a PDF. No photo was included.)
- [ ] If an own domain is chosen: repeat this from progressmiles.pages.dev to it, and check the domain's configuration.
- [ ] Obtain separate owner approval for domain purchase and public production deployment.
