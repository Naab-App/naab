// sort-imports-ignore
import { scan } from 'react-scan';
import { createElement, useEffect, useState } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { queryClient, readStoredConvexAuthTokens } from '@/lib/convex/client';
import { isPermissionError } from '@/lib/errors';
import { setRouterInstance } from '@/lib/routing/router';
import { routeTree } from '@/routeTree.gen';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { NavigationProgress } from '@/components/core/navigation-progress';
import { NotFound } from '@/components/core/not-found';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { RootProviders } from '@/components/core/root-providers';
import { getRouteType } from '@/constants/core/route-config';
import { isInvalidActiveOrganizationError } from '@/utils/common/active-organization-error';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import {
  cleanupAssetReloadSearchParam,
  clearAssetReloadSessionFlags,
  handleRecoverableAssetLoadError,
  isRecoverableAssetLoadError,
  registerAssetPreloadRecovery
} from '@/utils/core/asset-reload-recovery';
import { normalizePathname } from '@/utils/core/pathname';
import { getInitialReactScanOptionsInDev } from '@/entrypoints/react-scan-options';

initializeReactScanInDev();

const loadCriticalAppLocale = ensureLocaleLoaded;
const loadCriticalAuthLocale = ensureLocaleLoaded;

const POST_LOAD_SW_DELAY_MS = 15_000;
const NAVIGATION_PROGRESS_DELAY_AFTER_PAINT_MS = 15_000;
const NAVIGATION_PROGRESS_IDLE_FALLBACK_MS = 30_000;
const PROTECTED_APP_MOUNT_DELAY_AFTER_PAINT_MS = 8000;
const PROTECTED_APP_MOUNT_IDLE_FALLBACK_MS = 10000;

function showErrorToast(messageKey: string): void {
  void import('@/components/ui/toast').then(({ toast }) => {
    toast.error(i18n.t(messageKey));
  });
}

function initializeReactScanInDev() {
  if (import.meta.env.DEV) {
    scan({
      ...getInitialReactScanOptionsInDev(),
      trackUnnecessaryRenders: true
    });
  }
}

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreload: false,
  defaultStaleTime: 1000 * 60 * 5,
  defaultPendingMs: Number.POSITIVE_INFINITY,
  defaultPendingMinMs: 0,
  defaultPendingComponent: () => null,
  defaultViewTransition: false,
  disableGlobalCatchBoundary: true,
  defaultErrorComponent: RouteErrorFallback,
  defaultNotFoundComponent: NotFound,
  defaultOnCatch: (error) => {
    if (isRecoverableAssetLoadError(error)) {
      handleRecoverableAssetLoadError(error);

      return;
    }

    if (isInvalidActiveOrganizationError(error)) {
      showErrorToast('errors.codes.NO_ACTIVE_ORGANIZATION');
      void import('@/utils/common/active-organization-recovery')
        .then((module) => module.recoverInvalidActiveOrganization())
        .finally(() => {
          void router.navigate({ to: '/select-clinic', replace: true });
        });

      return;
    }

    if (isPermissionError(error)) {
      void router.navigate({ to: '/', replace: true });

      return;
    }

    showErrorToast('errors.default');
  }
});

setRouterInstance(router);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

function applyInitialDocumentLocale() {
  if (typeof document === 'undefined') {
    return;
  }

  const locale = getBootstrapLocale();
  const direction = getDirection(locale);

  document.documentElement.lang = locale;
  document.documentElement.dir = direction;
  document.body?.setAttribute('dir', direction);

  syncDocumentMeta(locale);
}

async function loadInitialLocale() {
  const locale = getBootstrapLocale();
  await ensureLocaleLoaded(locale);

  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }
}

function shouldUseCriticalAuthLocaleForInitialRoute(): boolean {
  if (typeof window === 'undefined' || readStoredConvexAuthTokens()) {
    return false;
  }

  const pathname = normalizePathname(window.location.pathname);

  return pathname === '/' || getRouteType(pathname) === 'guest';
}

function hydrateFullLocaleAfterPaint(
  locale = getBootstrapLocale(),
  delayAfterPaintMs = 2500
) {
  if (typeof window === 'undefined') {
    void ensureLocaleLoaded(locale)
      .then(() => i18n.changeLanguage(locale))
      .catch(() => undefined);

    return;
  }

  let hasStarted = false;
  let cancelSchedule: () => void = () => undefined;
  const events = ['pointerdown', 'touchstart', 'focusin', 'keydown'] as const;
  const removeInteractionListeners = () => {
    for (const eventName of events) {
      window.removeEventListener(eventName, loadFullLocale);
    }
  };
  const loadFullLocale = () => {
    if (hasStarted) {
      return;
    }

    hasStarted = true;
    removeInteractionListeners();
    cancelSchedule();

    void ensureLocaleLoaded(locale)
      .then(() => i18n.changeLanguage(locale))
      .catch(() => undefined);
  };

  for (const eventName of events) {
    window.addEventListener(eventName, loadFullLocale, {
      once: true,
      passive: eventName !== 'focusin' && eventName !== 'keydown'
    });
  }

  cancelSchedule = scheduleAfterFirstPaint(
    loadFullLocale,
    5000,
    delayAfterPaintMs
  );
}

function shouldUseCriticalAppLocaleForInitialRoute(): boolean {
  if (typeof window === 'undefined' || !readStoredConvexAuthTokens()) {
    return false;
  }

  return (
    getRouteType(normalizePathname(window.location.pathname)) === 'protected'
  );
}

function shouldDeferInitialProtectedAppMount(): boolean {
  if (typeof window === 'undefined' || !readStoredConvexAuthTokens()) {
    return false;
  }

  return (
    getRouteType(normalizePathname(window.location.pathname)) === 'protected'
  );
}

function waitForInitialProtectedAppMountSlot(): Promise<void> {
  if (!shouldDeferInitialProtectedAppMount()) {
    return Promise.resolve();
  }

  if (
    (window as Window & { __naabBootInteraction?: boolean })
      .__naabBootInteraction
  ) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let isResolved = false;
    let cancelSchedule: () => void = () => undefined;
    const events = ['pointerdown', 'touchstart', 'focusin', 'keydown'] as const;
    const removeInteractionListeners = () => {
      for (const eventName of events) {
        window.removeEventListener(eventName, resolveMountSlot);
      }
    };
    const resolveMountSlot = () => {
      if (isResolved) {
        return;
      }

      isResolved = true;
      removeInteractionListeners();
      cancelSchedule();
      resolve();
    };

    for (const eventName of events) {
      window.addEventListener(eventName, resolveMountSlot, {
        once: true,
        passive: eventName !== 'focusin' && eventName !== 'keydown'
      });
    }

    cancelSchedule = scheduleAfterFirstPaint(
      resolveMountSlot,
      PROTECTED_APP_MOUNT_IDLE_FALLBACK_MS,
      PROTECTED_APP_MOUNT_DELAY_AFTER_PAINT_MS
    );
  });
}

async function loadInitialLocaleForRoute() {
  const locale = getBootstrapLocale();

  if (shouldUseCriticalAuthLocaleForInitialRoute()) {
    await loadCriticalAuthLocale(locale);
    hydrateFullLocaleAfterPaint(locale);

    return;
  }

  if (shouldUseCriticalAppLocaleForInitialRoute()) {
    await loadCriticalAppLocale(locale);
    hydrateFullLocaleAfterPaint(locale, 15_000);

    return;
  }

  await loadInitialLocale();
}

function handleServiceWorkerNeedRefresh() {
  void Promise.all([
    import('@/stores/app-update'),
    import('@/utils/core/app-version')
  ]).then(([{ useAppUpdateStore }, appVersion]) => {
    useAppUpdateStore.getState().markUpdateAvailable({
      currentVersion: appVersion.CURRENT_APP_VERSION
    });
  });
}

function registerServiceWorker() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void import('virtual:pwa-register').then(({ registerSW }) => {
      const updateServiceWorker = registerSW({
        onNeedRefresh: handleServiceWorkerNeedRefresh,
        onNeedReload: handleServiceWorkerNeedRefresh
      });

      void import('@/utils/core/app-version').then((appVersion) => {
        appVersion.setServiceWorkerUpdateRunner(updateServiceWorker);
      });
    });
  }
}

function scheduleAfterPageLoad(
  task: () => void,
  delayAfterLoadMs: number,
  idleTimeoutMs = 5000
) {
  if (typeof window === 'undefined') {
    task();

    return () => undefined;
  }

  let isCancelled = false;
  let delayTimeoutId: number | null = null;
  let cancelAfterPaint: (() => void) | null = null;

  const run = () => {
    if (isCancelled) {
      return;
    }

    delayTimeoutId = window.setTimeout(() => {
      delayTimeoutId = null;
      if (!isCancelled) {
        cancelAfterPaint = scheduleAfterFirstPaint(task, idleTimeoutMs);
      }
    }, delayAfterLoadMs);
  };

  if (document.readyState === 'complete') {
    run();
  } else {
    window.addEventListener('load', run, { once: true });
  }

  return () => {
    isCancelled = true;
    window.removeEventListener('load', run);

    if (delayTimeoutId !== null) {
      window.clearTimeout(delayTimeoutId);
    }

    cancelAfterPaint?.();
  };
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterPageLoad(registerServiceWorker, POST_LOAD_SW_DELAY_MS);
}

function DeferredNavigationProgress() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let cancelSchedule: () => void = () => undefined;

    const events = ['pointerdown', 'touchstart', 'focusin', 'keydown'] as const;
    const removeInteractionListeners = () => {
      for (const eventName of events) {
        window.removeEventListener(eventName, markReady);
      }
    };
    const markReady = () => {
      if (isCancelled) {
        return;
      }

      removeInteractionListeners();
      cancelSchedule();
      setIsReady(true);
    };

    for (const eventName of events) {
      window.addEventListener(eventName, markReady, {
        once: true,
        passive: eventName !== 'focusin' && eventName !== 'keydown'
      });
    }

    cancelSchedule = scheduleAfterFirstPaint(
      markReady,
      NAVIGATION_PROGRESS_IDLE_FALLBACK_MS,
      NAVIGATION_PROGRESS_DELAY_AFTER_PAINT_MS
    );

    return () => {
      isCancelled = true;
      removeInteractionListeners();
      cancelSchedule();
    };
  }, []);

  if (!isReady) {
    return null;
  }

  return createElement(NavigationProgress, { router });
}

function mountApp() {
  const rootElement = document.getElementById('app');
  if (!rootElement) {
    return;
  }

  rootElement.innerHTML = '';
  ReactDOM.createRoot(rootElement).render(
    createElement(
      RootProviders,
      null,
      createElement(DeferredNavigationProgress),
      createElement(RouterProvider, { router })
    )
  );
}

export async function initApp() {
  registerAssetPreloadRecovery();
  await loadInitialLocaleForRoute().catch(() => undefined);
  applyInitialDocumentLocale();
  await waitForInitialProtectedAppMountSlot();
  mountApp();
  clearAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  scheduleNonCriticalStartupTasks();
}
