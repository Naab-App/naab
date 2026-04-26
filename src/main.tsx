import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { warmConnection } from '@/lib/common/network-warmup';
import { scheduleAfterFirstPaint } from '@/lib/common/schedule-after-first-paint';
import { convexDeploymentUrl, queryClient } from '@/lib/convex/client';
import { isPermissionError } from '@/lib/errors';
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
import { useAppUpdateStore } from '@/stores/app-update';
import {
  isInvalidActiveOrganizationError,
  recoverInvalidActiveOrganization
} from '@/utils/common/active-organization-recovery';

const SentryNavigationTracker = lazy(() =>
  import('@/components/core/sentry-navigation-tracker').then((m) => ({
    default: m.SentryNavigationTracker
  }))
);

const assetReloadParamKey = '__asset_reload';
const assetReloadStorageKeyPrefix = 'naab:asset-reload-retry:';
const assetReloadBuildToken = import.meta.env.VITE_BUILD_HASH || 'dev';
const dynamicImportFailurePattern =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;
const lightBackgroundModuleWarmupLoaders = [
  () => import('@/integrations/i18n/locales/en.json'),
  () => import('@/integrations/i18n/locales/ar.json')
] as const;
const globalInteractiveBackgroundModuleWarmupLoaders = [
  () => {
    // #region agent log
    fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '2ad89a'
      },
      body: JSON.stringify({
        sessionId: '2ad89a',
        runId: 'initial',
        hypothesisId: 'H5',
        location: 'src/main.tsx:45',
        message: 'notifications warmup import start',
        data: {
          performanceNow:
            typeof performance !== 'undefined'
              ? Math.round(performance.now())
              : null
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion

    return import('@/components/core/notifications-popover/notifications-popover').then(
      (module) => {
        // #region agent log
        fetch(
          'http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Debug-Session-Id': '2ad89a'
            },
            body: JSON.stringify({
              sessionId: '2ad89a',
              runId: 'initial',
              hypothesisId: 'H5',
              location: 'src/main.tsx:75',
              message: 'notifications warmup import end',
              data: {
                performanceNow:
                  typeof performance !== 'undefined'
                    ? Math.round(performance.now())
                    : null
              },
              timestamp: Date.now()
            })
          }
        ).catch(() => {});
        // #endregion

        return module;
      }
    );
  },
  () => warmNotificationPopoverData(),
  () => import('@/components/core/app-header-profile-menu-content'),
  () => import('@/components/core/deferred-layout-managers'),
  () =>
    import('@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog'),
  () => import('@/components/dialogts/core/payment-dialog/payment-dialog'),
  () =>
    import('@/components/common/data-table/data-table-action-bar/mobile-search-drawer'),
  () =>
    import('@/components/common/data-table/advanced-filters/advanced-filter-builder'),
  () =>
    import('@/components/common/data-table/column-settings-popover/column-settings-content'),
  () => import('@/components/pages/_app/side-bar/mobile-sidebar-drawer'),
  () => import('@/components/dialogts/common/pricing-dialog/pricing-dialog')
] as const;
const routeInteractiveBackgroundModuleWarmupLoaders = [
  () =>
    import('@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog'),
  () => import('@/components/dialogts/common/restock-dialog/restock-dialog'),
  () => import('@/components/dialogts/common/export-dialog/export-dialog'),
  () =>
    import('@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog'),
  () =>
    import('@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog'),
  () => import('@/components/dialogts/common/dialog-wrapper/dialog-wrapper'),
  () =>
    import('@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/clinic/clinic-dialog/expense-detail-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/family-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/patient-detail-dialogs'),
  () =>
    import('@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/sales/sales-dialog/payment-details-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/edit-name-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/edit-clinic-name-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-staff-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog'),
  () =>
    import('@/components/dialogts/pages/session-replay/session-replay-dialog/session-replay-add-bookmark-dialog')
] as const;
const heavyBackgroundModuleWarmupLoaders = [
  () => import('@/components/ui/sparkles'),
  () => import('@react-pdf/renderer'),
  () => import('@/components/pages/_app/patient-detail/prescription-pdf'),
  () => import('@/components/pages/_app/sales/invoice-pdf'),
  () => import('@/components/pages/_app/sales/payment-pdf')
] as const;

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

async function warmNotificationPopoverData(): Promise<void> {
  // #region agent log
  fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': '2ad89a'
    },
    body: JSON.stringify({
      sessionId: '2ad89a',
      runId: 'post-fix',
      hypothesisId: 'H1',
      location: 'src/main.tsx:183',
      message: 'notifications data warmup start',
      data: {
        performanceNow:
          typeof performance !== 'undefined'
            ? Math.round(performance.now())
            : null
      },
      timestamp: Date.now()
    })
  }).catch(() => {});
  // #endregion

  const [{ queries: notificationQueries }, { NOTIFICATIONS_POPOVER_LIMIT }] =
    await Promise.all([
      import('@/lib/convex/data/notifications/queries'),
      import('@/constants/core/notifications-popover')
    ]);
  const queryOptions = notificationQueries.list({
    limit: NOTIFICATIONS_POPOVER_LIMIT
  });

  await queryClient.prefetchQuery(queryOptions).catch(() => undefined);

  // #region agent log
  fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': '2ad89a'
    },
    body: JSON.stringify({
      sessionId: '2ad89a',
      runId: 'post-fix',
      hypothesisId: 'H1',
      location: 'src/main.tsx:224',
      message: 'notifications data warmup end',
      data: {
        performanceNow:
          typeof performance !== 'undefined'
            ? Math.round(performance.now())
            : null,
        queryStatus: queryClient.getQueryState(queryOptions.queryKey)?.status,
        fetchStatus: queryClient.getQueryState(queryOptions.queryKey)
          ?.fetchStatus
      },
      timestamp: Date.now()
    })
  }).catch(() => {});
  // #endregion
}

function getAssetReloadAttemptKey(pathname: string) {
  return `${assetReloadStorageKeyPrefix}${assetReloadBuildToken}:${normalizePathname(
    pathname
  )}`;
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

function initializeReactScanInDev() {
  if (import.meta.env.DEV) {
    void import('react-scan')
      .then(({ scan }) => {
        scan({ enabled: true });
      })
      .catch(() => undefined);
  }
}

function normalizePathname(pathname: string): string {
  return pathname !== '/' && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;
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
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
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
      toast.error(i18n.t('errors.permissionDenied'));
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

function waitForWarmupSlot(timeoutMs = 1500) {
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

function shouldWarmHeavyBackgroundModules() {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;

  if (connection?.saveData) {
    return false;
  }

  return !['slow-2g', '2g'].includes(connection?.effectiveType ?? '');
}

async function warmBackgroundModules() {
  for (const loadModule of globalInteractiveBackgroundModuleWarmupLoaders) {
    await waitForWarmupSlot();
    await loadModule().catch(() => undefined);
  }

  for (const loadModule of lightBackgroundModuleWarmupLoaders) {
    await waitForWarmupSlot();
    await loadModule().catch(() => undefined);
  }
}

async function warmRouteInteractiveModules() {
  for (const loadModule of routeInteractiveBackgroundModuleWarmupLoaders) {
    await waitForWarmupSlot();
    await loadModule().catch(() => undefined);
  }

  if (!shouldWarmHeavyBackgroundModules()) {
    return;
  }

  await waitForWarmupSlot(4000);

  for (const loadModule of heavyBackgroundModuleWarmupLoaders) {
    await waitForWarmupSlot(2500);
    await loadModule().catch(() => undefined);
  }
}

function getActiveRouteIds() {
  return new Set(router.state.matches.map((match) => match.routeId));
}

async function warmRouteChunks() {
  const activeRouteIds = getActiveRouteIds();
  const routes = Array.from(
    new Map(
      Object.values(router.routesByPath).map((route) => [route.id, route])
    ).values()
  ).filter((route) => !activeRouteIds.has(route.id));

  for (const route of routes) {
    if (getActiveRouteIds().has(route.id)) {
      continue;
    }

    await waitForWarmupSlot();

    if (getActiveRouteIds().has(route.id)) {
      continue;
    }

    await router.loadRouteChunk(route).catch(() => undefined);
  }
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterFirstPaint(registerServiceWorker);
  scheduleAfterFirstPaint(() => {
    void (async () => {
      await warmBackgroundModules();
      await warmRouteChunks();
      await warmRouteInteractiveModules();
    })();
  });
}

function scheduleSentryInit() {
  scheduleAfterFirstPaint(() => {
    void import('@/integrations/sentry/config').then((m) => {
      m.initSentry({ router });
    });
  });
}

function DeferredSentryNavigationTracker() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    scheduleAfterFirstPaint(() => {
      if (isMounted) {
        setIsReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!isReady) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <SentryNavigationTracker router={router} />
    </Suspense>
  );
}

function mountApp() {
  const rootElement = document.getElementById('app');
  if (!rootElement) {
    return;
  }

  rootElement.innerHTML = '';
  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <RootProviders>
        <NavigationProgress router={router} />
        <DeferredSentryNavigationTracker />
        <RouterProvider router={router} />
      </RootProviders>
    </StrictMode>
  );
}

async function initApp() {
  registerAssetPreloadRecovery();
  initializeReactScanInDev();
  preloadInitialAuthPage();
  await preloadInitialLocale().catch(() => undefined);
  applyInitialDocumentLocale();
  mountApp();
  scheduleSentryInit();
  clearInlineAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  scheduleNonCriticalStartupTasks();
}

void initApp();
