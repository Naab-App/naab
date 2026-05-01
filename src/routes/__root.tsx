import type { FileRouteTypes } from '@/routeTree.gen';
import type { QueryClient } from '@tanstack/react-query';
import {
  Outlet,
  createRootRouteWithContext,
  useRouterState
} from '@tanstack/react-router';
import { ConnectionCheckOverlay } from '@/components/core/connection-check-overlay/connection-check-overlay';
import { Layout } from '@/components/core/layout';
import { NotFound } from '@/components/core/not-found';
import { guardRoute } from '@/utils/core/route-guards';
import { isAppRouteMatch } from '@/utils/core/route-match';

interface RouterContext {
  queryClient: QueryClient;
}

function RootShell() {
  const isAppRoute = useRouterState({
    select: (state) => state.matches.some((m) => isAppRouteMatch(m.routeId))
  });

  return (
    <>
      <ConnectionCheckOverlay />
      <Outlet />
      {isAppRoute ? <Layout /> : null}
    </>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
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
