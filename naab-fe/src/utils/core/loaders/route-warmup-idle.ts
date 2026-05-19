const ROUTE_WARMUP_IDLE_TIMEOUT_MS = 2_000;
const ROUTE_WARMUP_FALLBACK_DELAY_MS = 16;
const ROUTE_WARMUP_PAUSE_POLL_MS = 250;

type IdleCapableWindow = Window & {
  requestIdleCallback?: (
    callback: IdleRequestCallback,
    options?: IdleRequestOptions
  ) => number;
};

export function isVisibleDocument(): boolean {
  return (
    typeof document === 'undefined' || document.visibilityState !== 'hidden'
  );
}

export function isRouteWarmupAllowedByConnection(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;

  if (!connection) {
    return true;
  }

  if (connection.saveData) {
    return false;
  }

  const effectiveType = connection.effectiveType;

  return effectiveType !== 'slow-2g' && effectiveType !== '2g';
}

export function scheduleIdle(callback: () => void): void {
  const idleWindow = window as IdleCapableWindow;

  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(callback, {
      timeout: ROUTE_WARMUP_IDLE_TIMEOUT_MS
    });

    return;
  }

  window.setTimeout(callback, ROUTE_WARMUP_FALLBACK_DELAY_MS);
}

export function scheduleAfterPageLoad(callback: () => void): void {
  const runOnIdle = () => {
    scheduleIdle(callback);
  };

  if (document.readyState === 'complete') {
    runOnIdle();

    return;
  }

  window.addEventListener('load', runOnIdle, { once: true });
}

export function schedulePausedRouteWarmup(resume: () => void): void {
  window.setTimeout(resume, ROUTE_WARMUP_PAUSE_POLL_MS);
}
