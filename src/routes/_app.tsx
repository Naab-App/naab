import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { authKeys, getSessionFn } from '@/api/auth';
import { branchesListQueryOptions } from '@/api/branches';
import {
  activeClinicMemberRoleQueryOptions,
  clinicMembersListQueryOptions
} from '@/api/clinics';
import {
  cashFlowQueryOptions,
  popularTreatmentsQueryOptions,
  salesStatsQueryOptions
} from '@/api/dashboard';
import { dentistsListQueryOptions } from '@/api/dentists';
import { invoicesListQueryOptions } from '@/api/invoices';
import {
  notificationsListQueryOptions,
  notificationsUnreadCountQueryOptions
} from '@/api/notifications';
import { patientsListQueryOptions } from '@/api/patients';
import { myPermissionsQueryOptions, permissionsKeys } from '@/api/permissions';
import type { MyPermissionsResponse } from '@/api/permissions';
import { subscriptionsListQueryOptions } from '@/api/subscriptions';
import { treasurySummaryQueryOptions } from '@/api/treasury';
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
    await context.queryClient.ensureQueryData(
      myPermissionsQueryOptions({
        organizationId,
        userId: refreshedUserId
      })
    );
    const permissions = context.queryClient.getQueryData<MyPermissionsResponse>(
      permissionsKeys.my({ organizationId, userId: refreshedUserId })
    );
    const myDentistId = permissions?.dentistId ?? undefined;
    await Promise.all([
      context.queryClient.prefetchQuery(patientsListQueryOptions()),
      context.queryClient.prefetchQuery(dentistsListQueryOptions()),
      context.queryClient.prefetchQuery(
        invoicesListQueryOptions({
          include: ['payments', 'appointments'],
          dentistId: myDentistId
        })
      ),
      context.queryClient.prefetchQuery(activeClinicMemberRoleQueryOptions()),
      context.queryClient.prefetchQuery(salesStatsQueryOptions()),
      context.queryClient.prefetchQuery(branchesListQueryOptions()),
      context.queryClient.prefetchQuery(
        appointmentsByDateQueryOptions(new Date(), {
          excludeFinished: true,
          dentistId: myDentistId
        })
      ),
      context.queryClient.prefetchQuery(
        subscriptionsListQueryOptions(organizationId)
      ),
      context.queryClient.prefetchQuery(notificationsListQueryOptions()),
      context.queryClient.prefetchQuery(notificationsUnreadCountQueryOptions()),
      context.queryClient.prefetchQuery(cashFlowQueryOptions('weekly')),
      context.queryClient.prefetchQuery(popularTreatmentsQueryOptions()),
      context.queryClient.prefetchQuery(clinicMembersListQueryOptions()),
      context.queryClient.prefetchQuery(treasurySummaryQueryOptions())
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
