import { authKeys, getSessionFn } from '@/api/auth';
import { clinicsKeys, getClinicsFn } from '@/api/clinics';
import type { QueryClient } from '@tanstack/react-query';
import {
  Outlet,
  createRootRouteWithContext,
  redirect
} from '@tanstack/react-router';

import LoadingSpinner from '@/components/common/loading-spinner';
import { Layout, TopLoadingBar } from '@/components/core';

interface MyRouterContext {
  queryClient: QueryClient;
}

interface RootShellProps {
  isPending: boolean;
}

function RootShell(props: RootShellProps) {
  return (
    <>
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
    const routeStaticData: { noProtection?: boolean; isAuthRoute?: boolean } =
      targetRoute?.staticData || {};
    const isRouteProtected = !routeStaticData?.noProtection;
    const isAuthRoute = routeStaticData?.isAuthRoute;

    let sessionPayload;
    try {
      sessionPayload = await queryClient.fetchQuery({
        queryKey: authKeys.getSession,
        queryFn: getSessionFn,
        staleTime: Infinity,
        gcTime: 1000 * 60 * 30,
        retry: false
      });
    } catch {
      // If fetch fails significantly (network etc), treat as unauth or handle error
      // For now, assuming failure means unauthenticated or unable to verify
      sessionPayload = null;
    }

    const isAuthenticated = !!sessionPayload?.data;

    if (isAuthRoute) {
      if (isAuthenticated) {
        throw redirect({
          to: '/dashboard',
          replace: true
        });
      }
      return;
    }

    if (!isRouteProtected) {
      return;
    }

    if (!isAuthenticated) {
      throw redirect({
        to: '/sign-in',
        replace: true
      });
    }

    if (targetRoute.routeId !== '/_auth/create-clinic') {
      let clinicsData;
      try {
        clinicsData = await queryClient.fetchQuery({
          queryKey: clinicsKeys.list(),
          queryFn: getClinicsFn,
          staleTime: Infinity,
          gcTime: 1000 * 60 * 30,
          retry: false
        });
      } catch {
        clinicsData = null;
      }

      if (clinicsData && clinicsData.length === 0) {
        throw redirect({ to: '/create-clinic', replace: true });
      }
    }
  },
  pendingComponent: () => <RootShell isPending={true} />,
  component: () => <RootShell isPending={false} />
});
