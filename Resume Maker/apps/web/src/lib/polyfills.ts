/**
 * Built-ins the app's libraries call that the oldest supported browsers lack (N9, Phase 9 M4: Chrome/Edge 111,
 * Safari 16.4, Firefox 128). Installed first on the page (main.tsx) and in pdf.js's worker (pdfjsWorker.ts);
 * importing this module installs them.
 *
 * Promise.withResolvers (Chrome 119, Safari 17.4): pdf.js 6 calls it directly, even in its legacy build, so without
 * this the preview, the ATS read-back and PDF import all failed on those browsers (found by
 * e2e/oldest-browser.spec.ts). Add an entry here only when that test finds a gap.
 */
function withResolvers<T>(this: PromiseConstructor) {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new this<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function installPolyfills(target: PromiseConstructor = Promise): void {
  if (typeof Reflect.get(target, 'withResolvers') === 'function') return;
  Object.defineProperty(target, 'withResolvers', { configurable: true, writable: true, value: withResolvers });
}

installPolyfills();
