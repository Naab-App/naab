import { StrictMode } from 'react';
import { isPermissionError } from '@/api';
import '@/config/env';
import { getDirection, i18n, resolveLocale } from '@/integrations/i18n/config';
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
import { DefaultPendingContent } from '@/components/core/route-pending-fallback';
import { RouteErrorFallback } from '@/components/core/route-error-fallback';
import { useAppUpdateStore } from '@/stores/app-update';
import { clearLegacyApiCaches } from '@/utils/common/clear-legacy-api-caches';

const router = createRouter({
  routeTree,
  defaultPreload: 'render',
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: Infinity,
  defaultStaleTime: Infinity,
  defaultPendingMs: 1000,
  defaultPendingMinMs: 500,
  defaultPendingComponent: DefaultPendingContent,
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
    onNeedRefresh: handleServiceWorkerNeedRefresh,
    onOfflineReady: () => toast(i18n.t('common.offlineReady'))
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

function initApp() {
  applyInitialDocumentLocale();
  mountApp();
  scheduleNonCriticalStartupTasks();
}

initApp();
