export function waitForWarmupSlot(timeoutMs = 1500): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof window === 'undefined') {
      resolve();

      return;
    }

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => resolve(), { timeout: timeoutMs });

      return;
    }

    globalThis.setTimeout(resolve, 32);
  });
}
