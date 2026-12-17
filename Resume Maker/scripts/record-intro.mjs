/**
 * Records the first-visit intro video (apps/web/src/features/intro) from the real app: `pnpm record:intro`.
 * Run it again after a UI change that the video shows, then watch the result before committing it.
 *
 * It builds nothing: run `pnpm build` first. It serves apps/web/dist with `vite preview` on its own port, clicks
 * through the app in Playwright's Chromium at 1280×720 with a visible pointer and a caption bar (both drawn only
 * for the recording), and saves apps/web/public/intro/intro.webm (VP8, no sound). The browser context is
 * temporary: the resume typed in the video is not stored anywhere.
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'apps/web/public/intro/intro.webm');
const PORT = 4180;
const URL = `http://localhost:${PORT}`;
const SIZE = { width: 1280, height: 720 };

// Started without a shell, so stopping it at the end stops the server itself (a shell would leave it running).
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'],
  { cwd: join(ROOT, 'apps/web'), stdio: 'ignore' },
);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(URL)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`vite preview did not start on ${URL} (did you run pnpm build?)`);
}

/** Pointer and caption bar, drawn into the page for the recording only. */
function installOverlay() {
  // Runs in the page (addInitScript sends the function's text), so everything it uses must be inside it.
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  const make = () => {
    if (document.getElementById('rec-pointer') || !document.body) return;
    const pointer = document.createElement('div');
    pointer.id = 'rec-pointer';
    pointer.style.cssText =
      'position:fixed;left:640px;top:360px;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;' +
      'background:rgba(220,38,38,.35);border:3px solid #dc2626;z-index:2147483647;pointer-events:none;' +
      'transition:left .7s ease,top .7s ease,transform .15s ease';
    const bar = document.createElement('div');
    bar.id = 'rec-caption';
    bar.style.cssText =
      // Large and above the player's controls: on a phone the whole video is shown about a quarter of this size.
      'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);width:max-content;max-width:1180px;' +
      'padding:16px 32px;border-radius:16px;background:rgba(17,24,39,.94);color:#fff;' +
      'font:700 42px/1.25 system-ui,sans-serif;text-align:center;z-index:2147483646;pointer-events:none;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.3);display:none';
    document.body.append(pointer, bar);
    const saved = sessionStorage.getItem('rec-state');
    if (saved) {
      const { x, y, text } = JSON.parse(saved);
      pointer.style.transition = 'none';
      pointer.style.left = `${x}px`;
      pointer.style.top = `${y}px`;
      bar.textContent = text;
      bar.style.display = text ? '' : 'none';
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', make);
  else make();
  new MutationObserver(make).observe(document.documentElement, { childList: true, subtree: true });
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function caption(page, text) {
  await page.evaluate((t) => {
    const el = document.getElementById('rec-caption');
    el.textContent = t;
    el.style.display = t ? '' : 'none';
    const state = JSON.parse(sessionStorage.getItem('rec-state') ?? '{"x":640,"y":360}');
    sessionStorage.setItem('rec-state', JSON.stringify({ ...state, text: t }));
  }, text);
}

/** Glides the pointer to the middle of `locator`, then optionally clicks it with a small press effect. */
async function point(page, locator, { click = false } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Not visible: ${locator}`);
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.evaluate(
    ([px, py]) => {
      const p = document.getElementById('rec-pointer');
      p.style.transition = 'left .7s ease,top .7s ease,transform .15s ease';
      p.style.left = `${px}px`;
      p.style.top = `${py}px`;
      const state = JSON.parse(sessionStorage.getItem('rec-state') ?? '{}');
      sessionStorage.setItem('rec-state', JSON.stringify({ ...state, x: px, y: py }));
    },
    [x, y],
  );
  await page.mouse.move(x, y, { steps: 10 });
  await pause(800);
  if (click) {
    await page.evaluate(() => (document.getElementById('rec-pointer').style.transform = 'scale(.7)'));
    await pause(150);
    await locator.click();
    await page.evaluate(() => (document.getElementById('rec-pointer').style.transform = ''));
  }
}

async function typeSlowly(page, locator, text) {
  await point(page, locator, { click: true });
  await locator.pressSequentially(text, { delay: 45 });
}

async function record(page) {
  await page.goto(URL);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await caption(page, 'Make your resume in minutes');
  await pause(1800);

  await caption(page, '1. Create a resume');
  await point(page, page.getByRole('link', { name: 'Go to my resumes' }), { click: true });
  await page.getByRole('heading', { level: 1, name: 'My resumes' }).waitFor();
  await point(page, page.getByRole('button', { name: 'Create resume' }).first(), { click: true });
  const dialog = page.getByRole('dialog', { name: 'Create a resume' });
  const resumeName = dialog.getByRole('textbox', { name: /Resume name/ });
  await resumeName.fill('');
  await typeSlowly(page, resumeName, 'Data Analyst');
  await caption(page, '…or import one you already have');
  await pause(1200);
  await point(page, dialog.getByRole('button', { name: 'Create resume' }), { click: true });

  await page.getByRole('textbox', { name: /Full name/ }).waitFor();
  // The "Created" notice would cover the preview.
  await page
    .getByRole('region', { name: /Notifications/ })
    .getByRole('button', { name: 'Dismiss notification' })
    .click({ timeout: 2000 })
    .catch(() => undefined);
  await caption(page, '2. Fill in each section');
  await typeSlowly(page, page.getByRole('textbox', { name: /Full name/ }), 'Asha Rao');
  await caption(page, 'The preview is your real PDF');
  await page.getByText('1 page').waitFor({ timeout: 30_000 });
  await pause(1500);

  await caption(page, '3. Download it as PDF or Word');
  await point(page, page.getByRole('button', { name: 'Download PDF' }).first());
  await point(page, page.getByRole('button', { name: 'Download Word' }).first());
  await pause(600);

  await caption(page, '4. Open Careers');
  await point(page, page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Careers' }), {
    click: true,
  });
  await page.getByRole('heading', { level: 1 }).waitFor();
  await caption(page, 'Pick an employer and apply with your resume');
  // Hovering the scrolling strip of career links pauses it.
  await point(page, page.locator('.career-ticker-mask'));
  await pause(2200);
  await caption(page, 'Your resumes stay on this device');
  await pause(2000);
}

const videoDir = await mkdtemp(join(tmpdir(), 'intro-video-'));
let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: videoDir, size: SIZE },
    // The pointer and caption bar are styled from script; the app's own policy stays in force for everything else.
    bypassCSP: true,
    serviceWorkers: 'block',
  });
  await context.addInitScript(() => localStorage.setItem('applymate.introSeen', '1'));
  await context.addInitScript(installOverlay);
  const page = await context.newPage();
  const started = Date.now();
  await record(page);
  await context.close();
  await page.video().saveAs(OUT);
  const { size } = await stat(OUT);
  console.log(`Saved ${OUT}: ${((Date.now() - started) / 1000).toFixed(1)} s, ${(size / 1024 / 1024).toFixed(2)} MB`);
} finally {
  await browser?.close();
  await rm(videoDir, { recursive: true, force: true });
  server.kill();
}
