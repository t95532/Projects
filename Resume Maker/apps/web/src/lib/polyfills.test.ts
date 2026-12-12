import { describe, expect, it } from 'vitest';
import { installPolyfills } from './polyfills.ts';

/** Calls target.withResolvers() without TypeScript's lib (the web build targets browsers that may lack it). */
function callWithResolvers(target: object) {
  const fn: unknown = Reflect.get(target, 'withResolvers');
  if (typeof fn !== 'function') throw new Error('withResolvers is missing');
  const made: unknown = Reflect.apply(fn, target, []);
  if (typeof made !== 'object' || made === null) throw new Error('withResolvers returned nothing');
  const promise: unknown = Reflect.get(made, 'promise');
  const resolve: unknown = Reflect.get(made, 'resolve');
  const reject: unknown = Reflect.get(made, 'reject');
  if (typeof resolve !== 'function' || typeof reject !== 'function') throw new Error('no resolve or reject');
  return {
    promise,
    resolve: (value: unknown) => Reflect.apply(resolve, undefined, [value]),
    reject: (reason: unknown) => Reflect.apply(reject, undefined, [reason]),
  };
}

describe('installPolyfills', () => {
  it('adds a working Promise.withResolvers where it is missing', async () => {
    // An old browser's Promise: a subclass whose inherited withResolvers is hidden.
    class OldPromise<T> extends Promise<T> {}
    Reflect.defineProperty(OldPromise, 'withResolvers', { value: undefined, configurable: true, writable: true });
    installPolyfills(OldPromise);

    const ok = callWithResolvers(OldPromise);
    expect(ok.promise).toBeInstanceOf(OldPromise);
    ok.resolve(7);
    await expect(ok.promise).resolves.toBe(7);

    const failed = callWithResolvers(OldPromise);
    failed.reject(new Error('no'));
    await expect(failed.promise).rejects.toThrow('no');
  });

  it('leaves a built-in Promise.withResolvers alone', () => {
    const before: unknown = Reflect.get(Promise, 'withResolvers');
    installPolyfills();
    expect(Reflect.get(Promise, 'withResolvers')).toBe(before);
  });
});
