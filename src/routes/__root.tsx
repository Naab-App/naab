import { authKeys, getSessionFn } from '@/api/auth';
import { clinicsKeys, getActiveClinicFn, getClinicsFn } from '@/api/clinics';
import type { QueryClient } from '@tanstack/react-query';
import {
  Outlet,
  createRootRouteWithContext,
  redirect
} from '@tanstack/react-router';

import { LoadingSpinner } from '@/components/common/loading-spinner';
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
      sessionPayload = null;
    }

    const sessionUser = sessionPayload?.data?.user;
    const sessionData = sessionPayload?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const isAuthenticated = !!sessionUser;
    const isEmailVerified = sessionUser?.emailVerified ?? false;
    const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
    const isVerifyEmailRoute = targetRoute.routeId === '/_auth/verify-email';
    const isCreateClinicRoute = targetRoute.routeId === '/_auth/create-clinic';
    const isSelectClinicRoute = targetRoute.routeId === '/_auth/select-clinic';
    const isClinicSetupRoute = isCreateClinicRoute || isSelectClinicRoute;

    if (isAuthenticated && !isEmailVerified) {
      if (!isVerifyEmailRoute) {
        throw redirect({
          to: '/verify-email',
          replace: true
        });
      }
      return;
    }

    if (isVerifyEmailRoute) {
      if (isAuthenticated && isEmailVerified) {
        throw redirect({
          to: '/dashboard',
          replace: true
        });
      }
      return;
    }

    if (isAuthRoute) {
      if (isAuthenticated) {
        if (!activeOrganizationId) {
          throw redirect({
            to: '/select-clinic',
            replace: true
          });
        }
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

    if (!isClinicSetupRoute) {
      if (!activeOrganizationId) {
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

        throw redirect({ to: '/select-clinic', replace: true });
      }

      let activeClinic;
      try {
        activeClinic = await queryClient.fetchQuery({
          queryKey: clinicsKeys.active,
          queryFn: getActiveClinicFn,
          staleTime: Infinity,
          gcTime: 1000 * 60 * 30,
          retry: false
        });
      } catch {
        activeClinic = null;
      }

      if (!activeClinic) {
        throw redirect({ to: '/select-clinic', replace: true });
      }
    }
  },
  pendingComponent: () => <RootShell isPending={true} />,
  component: () => <RootShell isPending={false} />
});
