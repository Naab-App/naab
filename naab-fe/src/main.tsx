import { StrictMode, createElement } from 'react';
import {
  ensureLocaleLoaded,
  getBootstrapLocale,
  getDirection,
  i18n
} from '@/integrations/i18n/config';
import { syncDocumentMeta } from '@/integrations/i18n/document-meta';
import { queryClient } from '@/lib/convex/client';
import { isPermissionError } from '@/lib/errors';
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
import { startAppResumeRecovery } from '@/utils/core/app-resume-recovery';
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

type IdleCapableWindow = Window &
  typeof globalThis & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number }
    ) => number;
  };

const STARTUP_IDLE_TASK_TIMEOUT_MS = 10_000;
const STARTUP_IDLE_TASK_FALLBACK_DELAY_MS = 2_500;

function AppStartupPending() {
  return createElement(
    'main',
    { className: 'flex h-dvh items-center justify-center overflow-hidden' },
    createElement('div', {
      className: 'h-1 w-32 rounded-full bg-muted animate-pulse'
    })
  );
}

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreload: 'intent',
  defaultPreloadDelay: 75,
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

function scheduleStartupIdleTask(task: () => void): void {
  const runOnIdle = () => {
    const idleWindow = window as IdleCapableWindow;

    if (typeof idleWindow.requestIdleCallback === 'function') {
      idleWindow.requestIdleCallback(task, {
        timeout: STARTUP_IDLE_TASK_TIMEOUT_MS
      });

      return;
    }

    window.setTimeout(task, STARTUP_IDLE_TASK_FALLBACK_DELAY_MS);
  };

  if (document.readyState === 'complete') {
    runOnIdle();

    return;
  }

  window.addEventListener('load', runOnIdle, { once: true });
}

function startNonCriticalStartupTasks() {
  startAppVersionUpdateChecks();
  scheduleStartupIdleTask(registerServiceWorker);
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
  await loadInitialLocale().catch(() => undefined);
  applyInitialDocumentLocale();
  mountApp();
  startAppResumeRecovery();
  clearAssetReloadSessionFlags();
  cleanupAssetReloadSearchParam();
  cleanupAppUpdateReloadSearchParam();
  startNonCriticalStartupTasks();
}

void initApp();
