import { describe, expect, test } from 'bun:test';

import { runLoaderPrefetchPlan } from './loader-prefetch';

describe('runLoaderPrefetchPlan', () => {
  test('returns critical results without waiting for deferred work', async () => {
    let resolveDeferred: (() => void) | null = null;
    let deferredSettled = false;

    const deferredPromise = new Promise<void>((resolve) => {
      resolveDeferred = () => {
        deferredSettled = true;
        resolve();
      };
    });

    const result = await runLoaderPrefetchPlan({
      critical: [Promise.resolve('critical')] as const,
      deferred: [deferredPromise]
    });

    expect(result).toEqual(['critical']);
    expect(deferredSettled).toBe(false);

    resolveDeferred?.();
    await deferredPromise;

    expect(deferredSettled).toBe(true);
  });

  test('ignores deferred failures', async () => {
    const result = await runLoaderPrefetchPlan({
      critical: [Promise.resolve('critical')] as const,
      deferred: [Promise.reject(new Error('background failure'))]
    });

    expect(result).toEqual(['critical']);
  });

  test('propagates critical failures', async () => {
    await expect(
      runLoaderPrefetchPlan({
        critical: [Promise.reject(new Error('critical failure'))] as const
      })
    ).rejects.toThrow('critical failure');
  });
});
