import type { QueryClient } from '@tanstack/react-query';
import {
  Outlet,
  createRootRouteWithContext,
  useRouterState
} from '@tanstack/react-router';
import { ConnectionCheckOverlay } from '@/components/core/connection-check-overlay/connection-check-overlay';
import { Layout } from '@/components/core/layout';
import { NotFound } from '@/components/core/not-found';
import { SubscriptionAccessOverlay } from '@/components/core/subscription-access-overlay/subscription-access-overlay';
import { SubscriptionEndedOverlay } from '@/components/core/subscription-ended-overlay/subscription-ended-overlay';
import { useLanguageSync } from '@/hooks/core/language-sync';
import { isAppRouteMatch } from '@/utils/core/route-match';

interface RouterContext {
  queryClient: QueryClient;
}

function RootShell() {
  const resolvedPathname = useRouterState({
    select: (state) =>
      state.resolvedLocation?.pathname ?? state.location.pathname
  });
  const isAppRoute = useRouterState({
    select: (state) => state.matches.some((m) => isAppRouteMatch(m.routeId))
  });
  useLanguageSync(resolvedPathname);

  return (
    <>
      {isAppRoute ? <SubscriptionAccessOverlay /> : null}
      {isAppRoute ? <SubscriptionEndedOverlay /> : null}
      <ConnectionCheckOverlay />
      <Outlet />
      {isAppRoute ? <Layout /> : null}
    </>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => <RootShell />,
  notFoundComponent: () => <NotFound />
});
