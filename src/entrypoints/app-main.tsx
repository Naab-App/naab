import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n,
  useCriticalAppLocale as loadCriticalAppLocale,
  useCriticalAuthLocale as loadCriticalAuthLocale
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import {
  convexDeploymentUrl,
  hasStoredConvexAuthCredentials,
  queryClient
} from '@/lib/convex/client';
import { setRouterInstance } from '@/lib/routing/router';
import { routeTree } from '@/routeTree.gen';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { RootProviders } from '@/components/core/root-providers';
import { RouteWarmupCoordinator } from '@/components/core/route-warmup-coordinator';
import { RoutePending } from '@/components/core/route-pending';
import { getRouteType } from '@/constants/core/route-config';
import { isInvalidActiveOrganizationError } from '@/utils/common/active-organization-error';
import { warmConnection } from '@/utils/common/network-warmup';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';

const LazyNavigationProgress = lazy(() =>
  import('@/components/core/navigation-progress').then((m) => ({
    default: m.NavigationProgress
  }))
);
const LazyRouteErrorFallback = lazy(() =>
  import('@/components/core/route-error-fallback').then((m) => ({
    default: m.RouteErrorFallback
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
  () => warmNotificationPopoverData(),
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

const POST_LOAD_SW_DELAY_MS = 15_000;
const POST_LOAD_WARMUP_DELAY_MS = 30_000;
const NAVIGATION_PROGRESS_DELAY_AFTER_PAINT_MS = 15_000;
const NAVIGATION_PROGRESS_IDLE_FALLBACK_MS = 30_000;
const PROTECTED_APP_MOUNT_DELAY_AFTER_PAINT_MS = 8000;
const PROTECTED_APP_MOUNT_IDLE_FALLBACK_MS = 10000;

const initialAuthPagePreloaders: Partial<
  Record<string, () => Promise<unknown>>
> = {
  '/sign-up': () => import('@/pages/_auth/sign-up'),
  '/forgot-password': () => import('@/pages/_auth/forgot-password'),
  '/set-new-password': () => import('@/pages/_auth/set-new-password')
};

if (convexDeploymentUrl) {
  warmConnection(convexDeploymentUrl);
}

function isAppRouteMatch(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

function isProtectedAppRouteActive(): boolean {
  return router.state.matches.some((match) => isAppRouteMatch(match.routeId));
}

async function warmNotificationPopoverData(): Promise<void> {
  if (!isProtectedAppRouteActive()) {
    return;
  }

  const [{ queries: notificationQueries }, { NOTIFICATIONS_POPOVER_LIMIT }] =
    await Promise.all([
      import('@/lib/convex/data/notifications/queries'),
      import('@/constants/core/notifications-popover')
    ]);
  const queryOptions = notificationQueries.list({
    limit: NOTIFICATIONS_POPOVER_LIMIT
  });

  await queryClient.prefetchQuery(queryOptions).catch(() => undefined);
}

function showErrorToast(messageKey: string): void {
  void import('@/components/ui/toast').then(({ toast }) => {
    toast.error(i18n.t(messageKey));
  });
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

function isPermissionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const data = (error as { data?: unknown }).data;
  const code =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as { code?: unknown }).code
      : data;

  return (
    (error as { isPermissionError?: boolean }).isPermissionError === true ||
    code === 'INSUFFICIENT_PERMISSIONS'
  );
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
  defaultPendingMs: 0,
  defaultPendingMinMs: 0,
  defaultPendingComponent: RoutePending,
  defaultViewTransition: false,
  defaultErrorComponent: (props) => (
    <Suspense fallback={null}>
      <LazyRouteErrorFallback {...props} />
    </Suspense>
  ),
  defaultOnCatch: (error) => {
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
      showErrorToast('errors.permissionDenied');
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

async function preloadInitialLocale() {
  const locale = getBootstrapLocale();
  await ensureLocaleLoaded(locale);

  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }
}

function shouldUseCriticalAuthLocaleForInitialRoute(): boolean {
  if (typeof window === 'undefined' || hasStoredConvexAuthCredentials()) {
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

  cancelSchedule = scheduleAfterFirstPaint(loadFullLocale, 5000, delayAfterPaintMs);
}

function shouldUseCriticalAppLocaleForInitialRoute(): boolean {
  if (typeof window === 'undefined' || !hasStoredConvexAuthCredentials()) {
    return false;
  }

  return getRouteType(normalizePathname(window.location.pathname)) === 'protected';
}

function shouldDeferInitialProtectedAppMount(): boolean {
  if (typeof window === 'undefined' || !hasStoredConvexAuthCredentials()) {
    return false;
  }

  return getRouteType(normalizePathname(window.location.pathname)) === 'protected';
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

async function preloadInitialLocaleForRoute() {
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

  await preloadInitialLocale();
}

function handleServiceWorkerNeedRefresh() {
  void Promise.all([
    import('@/stores/app-update'),
    import('@/components/ui/toast')
  ]).then(([{ useAppUpdateStore }, { toast }]) => {
    useAppUpdateStore.getState().setUpdateAvailable(true);
    toast(i18n.t('common.newVersionAvailable'), {
      duration: Infinity,
      action: {
        label: i18n.t('common.refresh'),
        onClick: () => window.location.reload()
      }
    });
  });
}

function registerServiceWorker() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void import('virtual:pwa-register').then(({ registerSW }) => {
      registerSW({
        onNeedRefresh: handleServiceWorkerNeedRefresh
      });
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

function scheduleNonCriticalStartupTasks() {
  scheduleAfterPageLoad(registerServiceWorker, POST_LOAD_SW_DELAY_MS);
  scheduleAfterPageLoad(() => {
    void import('@/utils/common/query-cache-image-preloader')
      .then((module) => {
        module.startQueryCacheImagePreloader(queryClient);
      })
      .catch(() => undefined);
  }, POST_LOAD_WARMUP_DELAY_MS);
  scheduleAfterPageLoad(() => {
    void import('@/lib/routing/app-image-preloaders')
      .then((module) => {
        if (!isProtectedAppRouteActive()) {
          return undefined;
        }

        return module.warmAppImageQueries(queryClient);
      })
      .catch(() => undefined);
  }, POST_LOAD_WARMUP_DELAY_MS);
  scheduleAfterPageLoad(() => {
    void (async () => {
      await warmBackgroundModules();
      await warmRouteInteractiveModules();
    })();
  }, POST_LOAD_WARMUP_DELAY_MS);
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

  return (
    <Suspense fallback={null}>
      <LazyNavigationProgress router={router} />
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
    <RootProviders>
      <RouteWarmupCoordinator router={router} />
      <DeferredNavigationProgress />
      <RouterProvider router={router} />
    </RootProviders>
  );
}

export async function initApp() {
  registerAssetPreloadRecovery();
  initializeReactScanInDev();
  preloadInitialAuthPage();
  await preloadInitialLocaleForRoute().catch(() => undefined);
  applyInitialDocumentLocale();
  await waitForInitialProtectedAppMountSlot();
  mountApp();
  clearInlineAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  scheduleNonCriticalStartupTasks();
}
