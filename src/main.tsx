import { StrictMode, createElement } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { convexDeploymentUrl, queryClient } from '@/lib/convex/client';
import { queries as notificationQueries } from '@/lib/convex/data/notifications/queries';
import { GC_TIME } from '@/lib/convex/query-timing';
import { isPermissionError } from '@/lib/errors';
import {
  restoreOfflineQueryCache,
  startOfflineQueryCachePersistence
} from '@/lib/offline/query-cache-persistence';
import { warmAppAssetsInIdleBatches } from '@/lib/routing/app-asset-warmers';
import {
  createGlobalInteractiveBackgroundModuleWarmupLoaders,
  warmBackgroundModules,
  warmRouteInteractiveModules
} from '@/lib/routing/background-module-warmup-loaders';
import { setRouterInstance } from '@/lib/routing/router';
import { routeTree } from '@/routeTree.gen';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { NavigationProgress } from '@/components/core/navigation-progress';
import { RootProviders } from '@/components/core/root-providers';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { RouteWarmupCoordinator } from '@/components/core/route-warmup-coordinator';
import { NOTIFICATIONS_POPOVER_LIMIT } from '@/constants/core/notifications-popover';
import { useAppUpdateStore } from '@/stores/app-update';
import {
  isInvalidActiveOrganizationError,
  recoverInvalidActiveOrganization
} from '@/utils/common/active-organization-recovery';
import { warmConnection } from '@/utils/common/network-warmup';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import { isConnectionWarmupAllowed } from '@/utils/core/connection-warmup';
import { normalizePathname } from '@/utils/core/pathname';
import { isAppRouteMatch } from '@/utils/core/route-match';
import { waitForWarmupSlot } from '@/utils/core/warmup-slot';

const assetReloadParamKey = '__asset_reload';
const assetReloadStorageKeyPrefix = 'naab:asset-reload-retry:';
const assetReloadBuildToken = import.meta.env.VITE_BUILD_HASH || 'dev';
const reactScanOptionsStorageKey = 'react-scan-options';
const dynamicImportFailurePattern =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;
const globalInteractiveBackgroundModuleWarmupLoaders =
  createGlobalInteractiveBackgroundModuleWarmupLoaders(
    warmNotificationPopoverData
  );

const initialAuthPagePreloaders: Partial<
  Record<string, () => Promise<unknown>>
> = {
  '/sign-in': () => import('@/pages/_auth/sign-in'),
  '/sign-up': () => import('@/pages/_auth/sign-up'),
  '/forgot-password': () => import('@/pages/_auth/forgot-password'),
  '/set-new-password': () => import('@/pages/_auth/set-new-password')
};

if (convexDeploymentUrl) {
  warmConnection(convexDeploymentUrl);
}

function isProtectedAppRouteActive(): boolean {
  return router.state.matches.some((match) => isAppRouteMatch(match.routeId));
}

async function warmNotificationPopoverData(): Promise<void> {
  if (!isProtectedAppRouteActive()) {
    return;
  }

  const queryOptions = notificationQueries.list({
    limit: NOTIFICATIONS_POPOVER_LIMIT
  });

  await queryClient
    .prefetchQuery({ ...queryOptions, gcTime: GC_TIME.SHORT })
    .catch(() => undefined);
}

function getAssetReloadAttemptKey(pathname: string) {
  return `${assetReloadStorageKeyPrefix}${assetReloadBuildToken}:${normalizePathname(
    pathname
  )}`;
}

function isBrowserOffline() {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

async function clearServiceWorkerCaches() {
  if (typeof caches === 'undefined') {
    return;
  }

  await Promise.allSettled(
    (await caches.keys()).map((cacheKey) => caches.delete(cacheKey))
  );
}

async function unregisterServiceWorkers() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  await Promise.allSettled(
    (await navigator.serviceWorker.getRegistrations()).map((registration) =>
      registration.unregister()
    )
  );
}

async function reloadToLatestBuildOnce() {
  if (typeof window === 'undefined') {
    return;
  }

  if (isBrowserOffline()) {
    return;
  }

  const attemptKey = getAssetReloadAttemptKey(window.location.pathname);
  if (sessionStorage.getItem(attemptKey) === '1') {
    return;
  }

  sessionStorage.setItem(attemptKey, '1');
  await Promise.allSettled([
    unregisterServiceWorkers(),
    clearServiceWorkerCaches()
  ]);

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set(assetReloadParamKey, Date.now().toString());
  window.location.replace(nextUrl.toString());
}

function cleanupAssetReloadSearchParam() {
  if (typeof window === 'undefined') {
    return;
  }

  const nextUrl = new URL(window.location.href);
  const hasAssetReloadParam = nextUrl.searchParams.has(assetReloadParamKey);
  const legacyV = nextUrl.searchParams.get('v');
  const hasLegacyReloadParam = !!legacyV && /^\d{10,}$/.test(legacyV);

  if (!hasAssetReloadParam && !hasLegacyReloadParam) {
    return;
  }

  nextUrl.searchParams.delete(assetReloadParamKey);
  if (hasLegacyReloadParam) {
    nextUrl.searchParams.delete('v');
  }

  const cleanedUrl = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
  window.history.replaceState(window.history.state, '', cleanedUrl);
}

function clearInlineAssetReloadSessionFlags() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const base = `${assetReloadStorageKeyPrefix}${normalizePathname(
      window.location.pathname
    )}`;
    sessionStorage.removeItem(base);
    sessionStorage.removeItem(`${base}:hard`);
  } catch {
    void 0;
  }
}

function registerAssetPreloadRecovery() {
  if (typeof window === 'undefined') {
    return;
  }

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void reloadToLatestBuildOnce();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : String(reason ?? '');

    if (!dynamicImportFailurePattern.test(message)) {
      return;
    }

    event.preventDefault();
    void reloadToLatestBuildOnce();
  });
}

function enablePersistedReactScanOptionsInDev() {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return;
  }

  try {
    const storedOptions = window.localStorage.getItem(
      reactScanOptionsStorageKey
    );
    const parsedOptions: unknown = storedOptions
      ? JSON.parse(storedOptions)
      : {};
    const nextOptions =
      parsedOptions && typeof parsedOptions === 'object'
        ? {
            ...(parsedOptions as Record<string, unknown>),
            enabled: true,
            showToolbar: true
          }
        : {
            enabled: true,
            showToolbar: true
          };

    window.localStorage.setItem(
      reactScanOptionsStorageKey,
      JSON.stringify(nextOptions)
    );
  } catch {
    void 0;
  }
}

async function initializeReactScanInDev() {
  if (import.meta.env.DEV) {
    enablePersistedReactScanOptionsInDev();

    const { scan } = await import('react-scan');

    scan({
      enabled: true,
      showToolbar: true
    });
  }
}

function preloadInitialAuthPage() {
  if (typeof window !== 'undefined') {
    void initialAuthPagePreloaders[
      normalizePathname(window.location.pathname)
    ]?.();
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
  defaultErrorComponent: RouteErrorFallback,
  defaultOnCatch: (error) => {
    if (isInvalidActiveOrganizationError(error)) {
      toast.error(i18n.t('errors.codes.NO_ACTIVE_ORGANIZATION'));
      void recoverInvalidActiveOrganization().finally(() => {
        void router.navigate({ to: '/select-clinic', replace: true });
      });

      return;
    }

    if (isPermissionError(error)) {
      void router.navigate({ to: '/', replace: true });

      return;
    }

    toast.error(i18n.t('errors.default'));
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

async function preloadInitialLocale() {
  const locale = getBootstrapLocale();
  await ensureLocaleLoaded(locale);

  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }
}

function handleServiceWorkerNeedRefresh() {
  useAppUpdateStore.getState().setUpdateAvailable(true);
  toast(i18n.t('common.newVersionAvailable'), {
    duration: Infinity,
    action: {
      label: i18n.t('common.refresh'),
      onClick: () => window.location.reload()
    }
  });
}

function registerServiceWorker() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    registerSW({
      onNeedRefresh: handleServiceWorkerNeedRefresh
    });
  }
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterFirstPaint(registerServiceWorker);
  scheduleAfterFirstPaint(() => {
    void (async () => {
      await warmAppAssetsInIdleBatches();
      await warmBackgroundModules({
        globalInteractiveBackgroundModuleWarmupLoaders,
        waitForWarmupSlot
      });
      await warmRouteInteractiveModules({
        isConnectionWarmupAllowed,
        waitForWarmupSlot
      });
    })();
  });
}

function mountApp() {
  const rootElement = document.getElementById('app');
  if (!rootElement) {
    return;
  }

  rootElement.innerHTML = '';
  ReactDOM.createRoot(rootElement).render(
    createElement(
      StrictMode,
      null,
      createElement(
        RootProviders,
        null,
        createElement(NavigationProgress, { router }),
        createElement(RouteWarmupCoordinator, { router }),
        createElement(RouterProvider, { router })
      )
    )
  );
}

async function initApp() {
  registerAssetPreloadRecovery();
  await restoreOfflineQueryCache(queryClient).catch(() => undefined);
  preloadInitialAuthPage();
  await preloadInitialLocale().catch(() => undefined);
  applyInitialDocumentLocale();
  mountApp();
  startOfflineQueryCachePersistence(queryClient);
  clearInlineAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  scheduleNonCriticalStartupTasks();
}

void (async () => {
  await initializeReactScanInDev();
  await initApp();
})();
