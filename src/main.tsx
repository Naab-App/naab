import { StrictMode } from 'react';
import { isPermissionError } from '@/api';
import '@/config/env';
import {
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { initSentry } from '@/integrations/sentry';
import { setRouterInstance } from '@/lib/router';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { routeTree } from '@/routeTree.gen';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { NavigationProgress } from '@/components/core/navigation-progress';
import { RootProviders } from '@/components/core/root-providers';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { RoutePending } from '@/components/core/route-pending';
import { useAppUpdateStore } from '@/stores/app-update';
import { clearLegacyApiCaches } from '@/utils/common/clear-legacy-api-caches';

const assetReloadKey = 'naab:asset-reload-retry';

function reloadToLatestBuildOnce() {
  if (typeof window === 'undefined') {
    return;
  }

  if (sessionStorage.getItem(assetReloadKey) === '1') {
    return;
  }

  sessionStorage.setItem(assetReloadKey, '1');
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('v', Date.now().toString());
  window.location.replace(nextUrl.toString());
}

function clearAssetReloadRetryFlag() {
  if (typeof window === 'undefined') {
    return;
  }

  sessionStorage.removeItem(assetReloadKey);
}

function registerAssetPreloadRecovery() {
  if (typeof window === 'undefined') {
    return;
  }

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadToLatestBuildOnce();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : String(reason ?? '');

    if (
      !/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
        message
      )
    ) {
      return;
    }

    event.preventDefault();
    reloadToLatestBuildOnce();
  });
}

function initializeReactScanInDev() {
  if (!import.meta.env.DEV) {
    return;
  }

  void import('react-scan')
    .then(({ scan }) => {
      scan({ enabled: true });
    })
    .catch(() => undefined);
}

function normalizePathname(pathname: string): string {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function preloadInitialAuthPage() {
  if (typeof window === 'undefined') {
    return;
  }

  const pathname = normalizePathname(window.location.pathname);
  switch (pathname) {
    case '/sign-in':
      void import('@/pages/_auth/sign-in');

      return;
    case '/sign-up':
      void import('@/pages/_auth/sign-up');

      return;
    case '/forgot-password':
      void import('@/pages/_auth/forgot-password');

      return;
    case '/set-new-password':
      void import('@/pages/_auth/set-new-password');
      break;
    default:
      break;
  }
}

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 1000 * 30,
  defaultStaleTime: 0,
  defaultPendingMs: Number.POSITIVE_INFINITY,
  defaultPendingMinMs: 0,
  defaultPendingComponent: RoutePending,
  defaultViewTransition: false,
  defaultErrorComponent: RouteErrorFallback,
  defaultOnCatch: (error) => {
    if (isPermissionError(error)) {
      toast.error(i18n.t('errors.permissionDenied'));
      void router.navigate({ to: '/dashboard', replace: true });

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

  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const direction = getDirection(locale);

  document.documentElement.lang = locale;
  document.documentElement.dir = direction;

  if (document.body) {
    document.body.dir = direction;
  }

  syncDocumentMeta(i18n.resolvedLanguage ?? i18n.language);
}

async function preloadInitialLocale() {
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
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
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  registerSW({
    onNeedRefresh: handleServiceWorkerNeedRefresh
  });
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterFirstPaint(() => {
    registerServiceWorker();
    void clearLegacyApiCaches();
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
        <RouterProvider router={router} />
      </RootProviders>
    </StrictMode>
  );
}

async function initApp() {
  initSentry();
  registerAssetPreloadRecovery();
  initializeReactScanInDev();
  preloadInitialAuthPage();
  await preloadInitialLocale().catch(() => undefined);
  applyInitialDocumentLocale();
  mountApp();
  clearAssetReloadRetryFlag();
  scheduleNonCriticalStartupTasks();
}

void initApp();
