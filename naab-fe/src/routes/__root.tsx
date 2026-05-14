import type { QueryClient } from '@tanstack/react-query';
import {
  Outlet,
  createRootRouteWithContext,
  useRouterState
} from '@tanstack/react-router';
import { ConnectionCheckOverlay } from '@/components/core/connection-check-overlay/connection-check-overlay';
import { Layout } from '@/components/core/layout';
import { SubscriptionAccessOverlay } from '@/components/core/subscription-access-overlay';
import { SubscriptionEndedOverlay } from '@/components/core/subscription-ended-overlay';
import { getRouteType } from '@/constants/core/route-config';
import { useAppearanceSync } from '@/hooks/core/appearance-sync';
import { useLanguageSync } from '@/hooks/core/language-sync';
import { useUserPreferencesSyncStatus } from '@/hooks/core/user-preferences-sync';
import { isAppRouteMatch } from '@/utils/core/route-match';

interface RouterContext {
  queryClient: QueryClient;
}

function RootShell() {
  const resolvedPathname = useRouterState({
    select: (state) =>
      state.resolvedLocation?.pathname ?? state.location.pathname
  });
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const hasAppRouteMatch = useRouterState({
    select: (state) => state.matches.some((m) => isAppRouteMatch(m.routeId))
  });
  const isAppRoute =
    hasAppRouteMatch && getRouteType(currentPathname) === 'protected';
  const userPreferencesSync = useUserPreferencesSyncStatus({
    enabled: isAppRoute
  });
  useLanguageSync(resolvedPathname);
  useAppearanceSync({
    disableTransitions: true,
    useDefaultAppearance: !isAppRoute || !userPreferencesSync.isReady
  });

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
  errorComponent: false,
  component: () => <RootShell />
});
