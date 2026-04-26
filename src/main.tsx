import { StrictMode, Suspense, lazy } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { warmConnection } from '@/lib/common/network-warmup';
import { scheduleAfterFirstPaint } from '@/lib/common/schedule-after-first-paint';
import { convexDeploymentUrl } from '@/lib/convex/client';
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
const backgroundModuleWarmupLoaders = [
  () => import('@/components/ui/sparkles'),
  () => import('@react-pdf/renderer'),
  () => import('@/components/pages/_app/patient-detail/prescription-pdf'),
  () => import('@/components/pages/_app/sales/invoice-pdf'),
  () => import('@/components/pages/_app/sales/payment-pdf'),
  () => import('@/integrations/i18n/locales/en.json'),
  () => import('@/integrations/i18n/locales/ar.json')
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
  scrollRestoration: true,
  defaultStructuralSharing: true,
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

function waitForWarmupSlot() {
  return new Promise<void>((resolve) => {
    if (typeof window === 'undefined') {
      resolve();

      return;
    }

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => resolve(), { timeout: 1500 });

      return;
    }

    globalThis.setTimeout(resolve, 32);
  });
}

async function warmBackgroundModules() {
  for (const loadModule of backgroundModuleWarmupLoaders) {
    await waitForWarmupSlot();
    await loadModule().catch(() => undefined);
  }
}

async function warmRouteChunks() {
  const activeRouteIds = new Set(
    router.state.matches.map((match) => match.routeId)
  );
  const routes = Array.from(
    new Map(
      Object.values(router.routesByPath).map((route) => [route.id, route])
    ).values()
  ).filter((route) => !activeRouteIds.has(route.id));

  for (const route of routes) {
    await waitForWarmupSlot();
    await router.loadRouteChunk(route).catch(() => undefined);
  }
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterFirstPaint(registerServiceWorker);
  scheduleAfterFirstPaint(() => {
    void (async () => {
      await warmRouteChunks();
      await warmBackgroundModules();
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
        <Suspense fallback={null}>
          <SentryNavigationTracker router={router} />
        </Suspense>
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
