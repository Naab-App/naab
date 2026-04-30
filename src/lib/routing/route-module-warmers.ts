import {
  APP_BACKGROUND_ROUTE_DATA_WARM_PATHS,
  type AppBackgroundRoutePath,
  defaultBackgroundSearchForPath
} from '@/lib/routing/app-route-data-warmers';

interface WarmupRouter {
  preloadRoute: (options: {
    to: AppBackgroundRoutePath;
    search: Record<string, unknown>;
  }) => Promise<unknown> | unknown;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
}

export interface RouteModuleWarmupOptions {
  paths?: readonly AppBackgroundRoutePath[];
  lcpTimeoutMs?: number;
  warmupSlotTimeoutMs?: number;
  isWarmupAllowed?: () => boolean;
  waitForLargestContentfulPaint?: (timeoutMs?: number) => Promise<void>;
  waitForWarmupSlot?: (timeoutMs?: number) => Promise<void>;
}

const DEFAULT_LCP_TIMEOUT_MS = 5000;
const DEFAULT_WARMUP_SLOT_TIMEOUT_MS = 1500;
const SLOW_EFFECTIVE_CONNECTION_TYPES = new Set(['slow-2g', '2g']);

function normalizePathname(pathname: string): string {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function getEffectiveDefaultPath(activePathname: string): string {
  const normalizedActive = normalizePathname(activePathname);

  return normalizedActive === '/' ? '/dashboard' : normalizedActive;
}

function shouldSkipPath(
  path: AppBackgroundRoutePath,
  effectiveDefaultPath: string
) {
  if (path === '/' || path === '/dashboard') {
    return (
      effectiveDefaultPath === '/' || effectiveDefaultPath === '/dashboard'
    );
  }

  return normalizePathname(path) === effectiveDefaultPath;
}

export function isRouteModuleWarmupAllowed(): boolean {
  if (
    typeof document !== 'undefined' &&
    document.visibilityState !== 'visible'
  ) {
    return false;
  }

  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (navigator as NavigatorWithConnection).connection;
  if (connection?.saveData) {
    return false;
  }

  return !SLOW_EFFECTIVE_CONNECTION_TYPES.has(connection?.effectiveType ?? '');
}

export function waitForLargestContentfulPaintOrTimeout(
  timeoutMs = DEFAULT_LCP_TIMEOUT_MS
): Promise<void> {
  if (
    typeof window === 'undefined' ||
    typeof PerformanceObserver === 'undefined'
  ) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let observer: PerformanceObserver | null = null;
    let timeoutId: number | null = null;
    let isResolved = false;

    const finish = () => {
      if (isResolved) {
        return;
      }

      isResolved = true;
      observer?.disconnect();
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      resolve();
    };

    timeoutId = window.setTimeout(finish, timeoutMs);

    try {
      observer = new PerformanceObserver((list) => {
        if (list.getEntries().length > 0) {
          finish();
        }
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      finish();
    }
  });
}

export function waitForRouteModuleWarmupSlot(
  timeoutMs = DEFAULT_WARMUP_SLOT_TIMEOUT_MS
): Promise<void> {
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

export function createRouteModuleWarmupRunner() {
  let sessionRouteModuleSweepComplete = false;
  let sessionRouteModuleSweepRunning = false;

  return async function warmRouteModulesInIdleBatches(
    router: WarmupRouter,
    activePathname: string,
    options: RouteModuleWarmupOptions = {}
  ): Promise<void> {
    const isWarmupAllowed =
      options.isWarmupAllowed ?? isRouteModuleWarmupAllowed;

    if (
      sessionRouteModuleSweepComplete ||
      sessionRouteModuleSweepRunning ||
      !isWarmupAllowed()
    ) {
      return;
    }

    sessionRouteModuleSweepRunning = true;

    try {
      const waitForLargestContentfulPaint =
        options.waitForLargestContentfulPaint ??
        waitForLargestContentfulPaintOrTimeout;
      await waitForLargestContentfulPaint(
        options.lcpTimeoutMs ?? DEFAULT_LCP_TIMEOUT_MS
      );

      if (!isWarmupAllowed()) {
        return;
      }

      const waitForWarmupSlot =
        options.waitForWarmupSlot ?? waitForRouteModuleWarmupSlot;
      const paths = options.paths ?? APP_BACKGROUND_ROUTE_DATA_WARM_PATHS;
      const effectiveDefaultPath = getEffectiveDefaultPath(activePathname);
      const warmedRouteKeys = new Set<string>();

      for (const path of paths) {
        await waitForWarmupSlot(
          options.warmupSlotTimeoutMs ?? DEFAULT_WARMUP_SLOT_TIMEOUT_MS
        );

        if (!isWarmupAllowed()) {
          return;
        }

        if (shouldSkipPath(path, effectiveDefaultPath)) {
          continue;
        }

        const search = defaultBackgroundSearchForPath(path);
        const routeKey = `${path}:${JSON.stringify(search)}`;
        if (warmedRouteKeys.has(routeKey)) {
          continue;
        }

        warmedRouteKeys.add(routeKey);

        await Promise.resolve(
          router.preloadRoute({
            to: path,
            search
          })
        ).catch(() => undefined);
      }

      sessionRouteModuleSweepComplete = true;
    } finally {
      sessionRouteModuleSweepRunning = false;
    }
  };
}

export const warmRouteModulesInIdleBatches = createRouteModuleWarmupRunner();
