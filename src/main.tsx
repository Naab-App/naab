import { StrictMode } from 'react';

import '@/config/env';

import { createRouter, RouterProvider } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { toast } from 'sonner';

import { getDirection, i18n, resolveLocale } from '@/integrations/i18n';
import { setRouterInstance } from '@/lib/router';
import { useAppUpdateStore } from '@/stores/app-update';
import { clearLegacyApiCaches } from '@/utils/common/clear-legacy-api-caches';

import {
  NavigationProgress,
  RootProviders,
  RouteErrorFallback,
  RoutePending
} from './components/core';
import { routeTree } from './routeTree.gen';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';

const initialLocale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
const initialDirection = getDirection(initialLocale);

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLocale;
  document.documentElement.dir = initialDirection;
  if (document.body) {
    document.body.dir = initialDirection;
  }
}

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 1000 * 30,
  defaultStaleTime: Infinity,
  defaultPendingMs: 0,
  defaultPendingMinMs: 0,
  defaultPendingComponent: RoutePending,
  defaultErrorComponent: RouteErrorFallback
});

setRouterInstance(router);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

async function initApp() {
  void clearLegacyApiCaches();

  if ('serviceWorker' in navigator) {
    registerSW({
      onNeedRefresh() {
        useAppUpdateStore.getState().setUpdateAvailable(true);
        toast(i18n.t('common.newVersionAvailable'), {
          duration: Infinity,
          action: {
            label: i18n.t('common.refresh'),
            onClick: () => window.location.reload()
          }
        });
      },
      onOfflineReady() {
        toast(i18n.t('common.offlineReady'));
      }
    });
  }

  const rootElement = document.getElementById('app');
  if (rootElement) {
    rootElement.innerHTML = '';
    const root = ReactDOM.createRoot(rootElement);
    root.render(
      <StrictMode>
        <RootProviders>
          <NavigationProgress router={router} />
          <RouterProvider router={router} />
        </RootProviders>
      </StrictMode>
    );
  }
}

initApp();
