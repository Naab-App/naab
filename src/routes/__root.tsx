import type { QueryClient } from '@tanstack/react-query';
import { Outlet, createRootRouteWithContext, redirect } from '@tanstack/react-router';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Layout, SessionWatcher, TopLoadingBar } from '@/components/core';
import {
  checkRoutePermission,
  fetchSession,
  handleAuthenticatedRedirect,
  isAuthRoute as checkIsAuthRoute,
  isClinicSetupRoute,
  isEmailVerificationRoute,
  isProtectedRoute,
  requireActiveOrganization,
  requireAuthenticated,
  requireEmailVerified,
  validateClinicAccess
} from '@/lib/route-guards';

interface MyRouterContext {
  queryClient: QueryClient;
}

interface RootShellProps {
  isPending: boolean;
}

function RootShell(props: RootShellProps) {
  return (
    <>
      <SessionWatcher />
      <TopLoadingBar />
      {props.isPending ? (
        <div className="flex items-center justify-center min-h-dvh">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <Outlet />
      )}
      <Layout />
    </>
  );
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  beforeLoad: async (options) => {
    const { context, matches } = options;
    const { queryClient } = context;

    const targetRoute = matches[matches.length - 1];
    const session = await fetchSession(queryClient);

    const routeInfo = {
      routeId: targetRoute.routeId,
      fullPath: targetRoute.fullPath,
      staticData: targetRoute.staticData as {
        noProtection?: boolean;
        isAuthRoute?: boolean;
      }
    };

    if (checkIsAuthRoute(routeInfo)) {
      if (session.isAuthenticated && session.isEmailVerified) {
        await handleAuthenticatedRedirect(session);
      }
      return;
    }

    if (isEmailVerificationRoute(routeInfo.routeId)) {
      if (session.isAuthenticated && session.isEmailVerified) {
        throw redirect({ to: '/dashboard', replace: true });
      }
      return;
    }

    requireEmailVerified(session);

    if (!isProtectedRoute(routeInfo)) {
      return;
    }

    requireAuthenticated(session);

    if (isClinicSetupRoute(routeInfo.routeId)) {
      return;
    }

    await requireActiveOrganization(queryClient, session);

    if (session.activeOrganizationId) {
      await validateClinicAccess(queryClient, session.activeOrganizationId);

      const routePath = targetRoute?.fullPath?.split('?')[0] ?? '';
      await checkRoutePermission(
        queryClient,
        routePath,
        session.activeOrganizationId,
        session.user?.id ?? null
      );
    }
  },
  pendingComponent: () => <RootShell isPending={true} />,
  component: () => <RootShell isPending={false} />
});
