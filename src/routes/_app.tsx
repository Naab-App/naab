import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { authKeys, getSessionFn } from '@/api/auth';
import { branchesListQueryOptions } from '@/api/branches';
import { activeClinicMemberRoleQueryOptions } from '@/api/clinics';
import { salesStatsQueryOptions } from '@/api/dashboard';
import { dentistsListQueryOptions } from '@/api/dentists';
import { invoicesListQueryOptions } from '@/api/invoices';
import {
  notificationsListQueryOptions,
  notificationsUnreadCountQueryOptions
} from '@/api/notifications';
import { patientsListQueryOptions } from '@/api/patients';
import { myPermissionsQueryOptions } from '@/api/permissions';
import { subscriptionsListQueryOptions } from '@/api/subscriptions';
import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';

import { NotificationsStreamProvider } from '@/components/core';
import { MobileSidebarDrawer, Sidebar } from '@/components/pages/_app';
import { useSubscriptionUsageSync } from '@/hooks/common/use-subscription-usage-sync';
import { useDocumentTitle } from '@/hooks/core/document-title';

export const Route = createFileRoute('/_app')({
  staticData: {
    noProtection: false
  },
  loader: async ({ context }) => {
    let session = context.queryClient.getQueryData(authKeys.getSession) as
      | Awaited<ReturnType<typeof getSessionFn>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const sessionUserId = session?.data?.user?.id ?? null;
    const hasSessionUser = !!sessionUserId;
    const hasActiveOrganization = !!sessionData?.activeOrganizationId;
    if (!hasSessionUser || !hasActiveOrganization) {
      session = await context.queryClient.fetchQuery({
        queryKey: authKeys.getSession,
        queryFn: getSessionFn,
        staleTime: 0
      });
    }
    const refreshedSessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const sessionUser = session?.data?.user ?? null;
    const organizationId = refreshedSessionData?.activeOrganizationId ?? null;
    const refreshedUserId = sessionUser?.id ?? null;
    if (!sessionUser) {
      throw redirect({ to: '/sign-in', replace: true });
    }
    if (!organizationId) {
      throw redirect({ to: '/select-clinic', replace: true });
    }
    // let clinicsWithOwner;
    // try {
    //   clinicsWithOwner = await context.queryClient.fetchQuery({
    //     queryKey: clinicsKeys.listWithOwner(),
    //     queryFn: getClinicsWithOwnerFn,
    //     staleTime: 0
    //   });
    // } catch {
    //   clinicsWithOwner = null;
    // }
    // const activeClinicInfo = clinicsWithOwner?.find(
    //   (c) => c.id === organizationId
    // );
    // if (activeClinicInfo && !activeClinicInfo.hasAccess) {
    //   context.queryClient.removeQueries({ queryKey: clinicsKeys.active });
    //   context.queryClient.removeQueries({ queryKey: authKeys.getSession });
    //   throw redirect({ to: '/select-clinic', replace: true });
    // }

    await context.queryClient.ensureQueryData(
      myPermissionsQueryOptions({
        organizationId,
        userId: refreshedUserId
      })
    );
    await Promise.all([
      context.queryClient.prefetchQuery(patientsListQueryOptions()),
      context.queryClient.prefetchQuery(dentistsListQueryOptions()),
      context.queryClient.prefetchQuery(invoicesListQueryOptions()),
      context.queryClient.prefetchQuery(activeClinicMemberRoleQueryOptions()),
      context.queryClient.prefetchQuery(salesStatsQueryOptions()),
      context.queryClient.prefetchQuery(branchesListQueryOptions()),
      context.queryClient.prefetchQuery(
        appointmentsByDateQueryOptions(new Date())
      ),
      context.queryClient.prefetchQuery(
        subscriptionsListQueryOptions(organizationId)
      ),
      context.queryClient.prefetchQuery(notificationsListQueryOptions()),
      context.queryClient.prefetchQuery(notificationsUnreadCountQueryOptions())
    ]);
  },
  component: RouteComponent
});

function RouteComponent() {
  useSubscriptionUsageSync();
  useDocumentTitle();
  return (
    <NotificationsStreamProvider>
      <main className="flex-1 flex overflow-y-hidden h-dvh">
        <Sidebar className="hidden md:flex" />
        <MobileSidebarDrawer className="md:hidden" />
        <div className="flex-1 min-w-0 flex flex-col overflow-y-hidden">
          <div className="flex-1 min-h-0 overflow-y-hidden">
            <Outlet />
          </div>
        </div>
      </main>
    </NotificationsStreamProvider>
  );
}
