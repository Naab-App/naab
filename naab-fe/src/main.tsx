import { StrictMode, createElement } from 'react';
import '@/integrations/i18n/config';
import { router } from '@/lib/routing/app-router';
import { registerAppServiceWorker } from '@/pwa/register';
import { RouterProvider } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';
import './styles.css';
import { NavigationProgress } from '@/components/core/navigation-progress';
import { RootProviders } from '@/components/core/root-providers';
import { cleanupAppUpdateReloadSearchParam } from '@/utils/core/loaders/app-version';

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

function initApp() {
  mountApp();
  cleanupAppUpdateReloadSearchParam();
  registerAppServiceWorker();
}

void initApp();
