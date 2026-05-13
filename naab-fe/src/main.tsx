import { StrictMode, createElement } from 'react';
import { getInitialReactScanOptionsInDev } from '@/entrypoints/react-scan-options';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { queryClient } from '@/lib/convex/client';
import { isPermissionError } from '@/lib/errors';
import {
  restoreOfflineQueryCache,
  startOfflineQueryCachePersistence
} from '@/lib/offline/query-cache-persistence';
import { setRouterInstance } from '@/lib/routing/router';
import { routeTree } from '@/routeTree.gen';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { NavigationProgress } from '@/components/core/navigation-progress';
import { NotFound } from '@/components/core/not-found';
import { RootProviders } from '@/components/core/root-providers';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { useAppUpdateStore } from '@/stores/app-update';
import {
  isInvalidActiveOrganizationError,
  recoverInvalidActiveOrganization
} from '@/utils/common/active-organization-recovery';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import {
  recoverAppAfterResume,
  startAppResumeRecovery
} from '@/utils/core/app-resume-recovery';
import {
  CURRENT_APP_VERSION,
  cleanupAppUpdateReloadSearchParam,
  setServiceWorkerUpdateRunner,
  startAppVersionUpdateChecks
} from '@/utils/core/app-version';
import {
  cleanupAssetReloadSearchParam,
  clearAssetReloadSessionFlags,
  handleRecoverableAssetLoadError,
  isRecoverableAssetLoadError,
  registerAssetPreloadRecovery
} from '@/utils/core/asset-reload-recovery';

const OFFLINE_CACHE_RESTORE_TIMEOUT_MS = 1500;

async function initializeReactScanInDev() {
  if (!import.meta.env.DEV) {
    return;
  }

  try {
    const { scan } = await import('react-scan');
    scan(getInitialReactScanOptionsInDev());
  } catch {
    void 0;
  }
}

function AppStartupPending() {
  return createElement(
    'main',
    { className: 'flex h-dvh items-center justify-center overflow-hidden' },
    createElement('div', {
      className: 'h-1 w-32 rounded-full bg-muted animate-pulse'
    })
  );
}

function restoreOfflineQueryCacheForStartup() {
  return Promise.race([
    restoreOfflineQueryCache(queryClient),
    new Promise<boolean>((resolve) => {
      window.setTimeout(() => resolve(false), OFFLINE_CACHE_RESTORE_TIMEOUT_MS);
    })
  ]).catch(() => false);
}

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreload: false,
  defaultStaleTime: 1000 * 60 * 5,
  defaultPendingMs: 300,
  defaultPendingMinMs: 0,
  defaultPendingComponent: AppStartupPending,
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

async function loadInitialLocale() {
  const locale = getBootstrapLocale();
  await ensureLocaleLoaded(locale);

  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }
}

function handleServiceWorkerNeedRefresh() {
  useAppUpdateStore.getState().markUpdateAvailable({
    currentVersion: CURRENT_APP_VERSION
  });
}

function registerServiceWorker() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const updateServiceWorker = registerSW({
      onNeedRefresh: handleServiceWorkerNeedRefresh,
      onNeedReload: handleServiceWorkerNeedRefresh
    });

    setServiceWorkerUpdateRunner(updateServiceWorker);
  }
}

function scheduleNonCriticalStartupTasks() {
  scheduleAfterFirstPaint(() => {
    startAppVersionUpdateChecks();
  });
  scheduleAfterFirstPaint(registerServiceWorker);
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
        createElement(RouterProvider, { router })
      )
    )
  );
}

async function initApp() {
  registerAssetPreloadRecovery();
  const didRestoreOfflineCache = await restoreOfflineQueryCacheForStartup();
  await loadInitialLocale().catch(() => undefined);
  applyInitialDocumentLocale();
  mountApp();
  startOfflineQueryCachePersistence(queryClient);
  startAppResumeRecovery();
  clearAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  cleanupAppUpdateReloadSearchParam();
  scheduleNonCriticalStartupTasks();
  if (didRestoreOfflineCache) {
    scheduleAfterFirstPaint(() => {
      recoverAppAfterResume('offline-cache-restore', { force: true });
    });
  }
}

void (async () => {
  await initializeReactScanInDev();
  await initApp();
})();
