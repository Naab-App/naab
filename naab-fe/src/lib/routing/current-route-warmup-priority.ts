type WarmupTask<T> = () => T | Promise<T>;

export const CURRENT_ROUTE_WARMUP_PRIORITY_MAX_DELAY_MS = 1000;

interface CurrentRouteWarmupPriorityOptions {
  maxDelayMs?: number;
  waitForFutureCurrentRouteWarmup?: boolean;
}

let currentRouteWarmup: Promise<unknown> | null = null;
let currentRouteWarmupToken = 0;

function normalizeDelayMs(delayMs?: number): number {
  const normalized =
    typeof delayMs === 'number' && Number.isFinite(delayMs) ? delayMs : 0;

  return Math.max(
    0,
    Math.min(normalized, CURRENT_ROUTE_WARMUP_PRIORITY_MAX_DELAY_MS)
  );
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, delayMs);
  });
}

async function waitForSettledOrDelay(
  promise: Promise<unknown>,
  delayMs: number
): Promise<void> {
  await Promise.race([promise.catch(() => undefined), wait(delayMs)]);
}

export function startCurrentRouteWarmup<T>(
  task: WarmupTask<T>
): Promise<T | undefined> {
  const token = ++currentRouteWarmupToken;
  const warmup = Promise.resolve()
    .then(task)
    .catch(() => undefined)
    .finally(() => {
      if (currentRouteWarmupToken === token) {
        currentRouteWarmup = null;
      }
    });

  currentRouteWarmup = warmup;

  return warmup;
}

export async function waitForCurrentRouteWarmupPriority(
  options: CurrentRouteWarmupPriorityOptions = {}
): Promise<void> {
  const maxDelayMs = normalizeDelayMs(
    options.maxDelayMs ?? CURRENT_ROUTE_WARMUP_PRIORITY_MAX_DELAY_MS
  );

  if (maxDelayMs === 0) {
    return;
  }

  const deadline = Date.now() + maxDelayMs;
  const activeWarmup = currentRouteWarmup;

  if (activeWarmup) {
    await waitForSettledOrDelay(activeWarmup, maxDelayMs);

    return;
  }

  if (!options.waitForFutureCurrentRouteWarmup) {
    return;
  }

  while (Date.now() < deadline) {
    const remainingMs = deadline - Date.now();
    await wait(Math.min(16, remainingMs));

    if (currentRouteWarmup) {
      await waitForSettledOrDelay(
        currentRouteWarmup,
        Math.max(0, deadline - Date.now())
      );

      return;
    }
  }
}

export async function runAfterCurrentRouteWarmupPriority<T>(
  task: WarmupTask<T>,
  options?: CurrentRouteWarmupPriorityOptions
): Promise<T> {
  await waitForCurrentRouteWarmupPriority(options);

  return task();
}
