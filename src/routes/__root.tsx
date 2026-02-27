import type { FileRouteTypes } from '@/routeTree.gen';
import { Outlet, createRootRoute } from '@tanstack/react-router';
import { Layout } from '@/components/core/layout';
import { NotFound } from '@/components/core/not-found';
import { guardRoute } from '@/utils/core/route-guards';

function RootShell() {
  return (
    <>
      <Outlet />
      <Layout />
    </>
  );
}

export const Route = createRootRoute({
  beforeLoad: async ({ matches }) => {
    const targetRoute = matches[matches.length - 1];
    const routePath = (targetRoute?.fullPath ??
      '/') as FileRouteTypes['fullPaths'];

    const guardResult = guardRoute(routePath);

    if (guardResult instanceof Promise) {
      await guardResult;
    }
  },
  component: () => <RootShell />,
  notFoundComponent: () => <NotFound />
});
