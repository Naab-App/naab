import { api } from '@/api';
import { Outlet, createFileRoute } from '@tanstack/react-router';

import { Sidebar } from '@/components/pages/_app';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useNotificationsStream } from '@/hooks/core/notifications-stream';
import { queryClient } from '@/integrations/tanstack-query/root-provider';

export const Route = createFileRoute('/_app')({
  loader: async () => {
    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = session?.data?.user?.id ?? null;

    const [activeClinic] = await Promise.all([
      queryClient.ensureQueryData(api.clinics.queryOptions.active()),
      queryClient.ensureQueryData(
        api.permissions.queryOptions.my({
          organizationId: organizationId!,
          userId
        })
      ),
      queryClient.ensureQueryData(api.clinics.queryOptions.activeMemberRole()),
      queryClient.ensureQueryData(
        api.branches.queryOptions.list({ limit: 1 })
      )
    ]);

    if (activeClinic?.id) {
      await queryClient.ensureQueryData(
        api.subscriptions.queryOptions.list(activeClinic.id)
      );
    }

    queryClient.prefetchQuery(api.subscriptions.queryOptions.usage());
  },
  component: RouteComponent
});

function RouteComponent() {
  useDocumentTitle();
  useNotificationsStream();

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
