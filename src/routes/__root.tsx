import { Outlet, createRootRoute } from '@tanstack/react-router';

import { Layout, NavigationProgress } from '@/components/core';
import { guardRoute } from '@/utils/core';
import type { FileRouteTypes } from '@/routeTree.gen';

function RootShell() {
  return (
    <>
      <NavigationProgress />
      <Outlet />
      <Layout />
    </>
  );
}

export const Route = createRootRoute({
  beforeLoad: async ({ matches }) => {
    const targetRoute = matches[matches.length - 1];
    const routePath = (targetRoute?.fullPath ?? '/') as FileRouteTypes['fullPaths'];
    await guardRoute(routePath);
  },
  component: () => <RootShell />
});
