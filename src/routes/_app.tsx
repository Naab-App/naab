import { createFileRoute, Outlet } from '@tanstack/react-router';

import { api } from '@/api';
import { preloadNotificationsPopover } from '@/components/core/notifications-popover/query-options';
import { Sidebar } from '@/components/pages/_app';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useSSE } from '@/hooks/core/sse';
import { useOrganizationCacheBoundary } from '@/hooks/core/use-organization-cache-boundary';
import { queryClient } from '@/integrations/tanstack-query/root-provider';

export const Route = createFileRoute('/_app')({
  loader: async () => {
    const session = await queryClient.ensureQueryData(
      api.auth.queryOptions.session()
    );
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = session?.data?.user?.id ?? null;

    const activeClinicPromise = queryClient.ensureQueryData(
      api.clinics.queryOptions.active()
    );
    const branchesPromise = queryClient.ensureQueryData(
      api.branches.queryOptions.list()
    );
    const permissionsPromise =
      organizationId && userId
        ? queryClient.ensureQueryData(
            api.permissions.queryOptions.my({
              organizationId,
              userId
            })
          )
        : Promise.resolve(null);
    const notificationsPromise = queryClient.ensureQueryData(
      api.notifications.queryOptions.list({
        limit: 20
      })
    );

    void preloadNotificationsPopover();

    const [activeClinic] = await Promise.all([
      activeClinicPromise,
      branchesPromise,
      permissionsPromise,
      notificationsPromise
    ]);

    void queryClient.prefetchQuery(api.clinics.queryOptions.activeMemberRole());

    if (activeClinic?.id) {
      void queryClient.prefetchQuery(
        api.subscriptions.queryOptions.list(activeClinic.id)
      );
    }

    void queryClient.prefetchQuery(api.subscriptions.queryOptions.usage());
  },
  component: RouteComponent
});

function RouteComponent() {
  useDocumentTitle();
  useSSE();
  useOrganizationCacheBoundary();

  return (
    <main className="flex-1 flex overflow-y-hidden h-dvh">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col overflow-y-hidden">
        <div className="flex-1 min-h-0 overflow-y-hidden">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
