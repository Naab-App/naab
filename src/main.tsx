import { StrictMode } from 'react';

import { getDirection, i18n, resolveLocale } from '@/integrations/i18n';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import ReactDOM from 'react-dom/client';

import { getContext, RootProviders, RouteErrorFallback } from './components/core';
import { routeTree } from './routeTree.gen';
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
  context: {
    ...getContext()
  },
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 0,
  // Keep previous page visible during navigation (TopLoadingBar shows progress)
  defaultPendingMs: Infinity,
  // Safety fallback for uncaught errors
  defaultErrorComponent: RouteErrorFallback
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('app');
if (rootElement && !rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <RootProviders>
        <RouterProvider router={router} />
      </RootProviders>
    </StrictMode>
  );
}
