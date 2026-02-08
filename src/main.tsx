import { StrictMode } from 'react';

import '@/config/env';
import { getDirection, i18n, resolveLocale } from '@/integrations/i18n';
import { setRouterInstance } from '@/lib/router';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import { useAppUpdateStore } from '@/stores/app-update';
import { toast } from 'sonner';
import { registerSW } from 'virtual:pwa-register';

import { CollapsibleDescription } from '@/components/ui/sonner';

import {
  NavigationProgress,
  RootProviders,
  RouteErrorFallback,
  RoutePending
} from './components/core';
import { routeTree } from './routeTree.gen';
import './styles.css';

const FONT_LOAD_TIMEOUT = 3000;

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
  defaultPendingMs: Infinity,
  defaultPendingComponent: RoutePending,
  defaultErrorComponent: RouteErrorFallback
});

setRouterInstance(router);

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

function loadFonts() {
  const fontPromises = Promise.all([
    document.fonts.load('400 1em Tajawal'),
    document.fonts.load('500 1em Tajawal'),
    document.fonts.load('700 1em Tajawal')
  ]);

  const timeout = new Promise<void>((resolve) => {
    setTimeout(resolve, FONT_LOAD_TIMEOUT);
  });

  return Promise.race([fontPromises.then(() => undefined), timeout]);
}

async function initApp() {
  if ('serviceWorker' in navigator) {
    registerSW({
      onNeedRefresh() {
        useAppUpdateStore.getState().setUpdateAvailable(true);
        toast(i18n.t('common.newVersionAvailable'), {
          duration: Infinity,
          description: (
            <CollapsibleDescription>
              {i18n.t('common.refreshToUpdate')}
            </CollapsibleDescription>
          ),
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

  await document.fonts.ready;
  await loadFonts();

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
