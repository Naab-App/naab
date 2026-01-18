import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { authKeys, getSessionFn } from '@/api/auth';
import { branchesListQueryOptions } from '@/api/branches';
import { activeClinicMemberRoleQueryOptions } from '@/api/clinics';
import { salesStatsQueryOptions } from '@/api/dashboard';
import { dentistsListQueryOptions } from '@/api/dentists';
import { invoicesListQueryOptions } from '@/api/invoices';
import { patientsListQueryOptions } from '@/api/patients';
import { myPermissionsQueryOptions } from '@/api/permissions';
import { subscriptionsListQueryOptions } from '@/api/subscriptions';
import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';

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
    if (!session?.data?.session?.activeOrganizationId) {
      session = await context.queryClient.fetchQuery({
        queryKey: authKeys.getSession,
        queryFn: getSessionFn,
        staleTime: 0
      });
    }
    if (!session?.data?.session?.activeOrganizationId) {
      throw redirect({ to: '/select-clinic', replace: true });
    }
    const organizationId = session.data.session.activeOrganizationId;
    await context.queryClient.ensureQueryData(myPermissionsQueryOptions());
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
      )
    ]);
  },
  component: RouteComponent
});

function RouteComponent() {
  useSubscriptionUsageSync();
  useDocumentTitle();
  return (
    <main className="flex-1 flex overflow-y-hidden h-dvh">
      <Sidebar className="hidden md:flex" />
      <MobileSidebarDrawer className="md:hidden" />
      <div className="flex-1 min-w-0 flex flex-col overflow-y-hidden">
        <div className="flex-1 min-h-0 overflow-y-hidden">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
