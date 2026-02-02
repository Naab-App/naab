import { api } from '@/api';
import { Outlet, createFileRoute } from '@tanstack/react-router';

import { Sidebar } from '@/components/pages/_app';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useNotificationsStream } from '@/hooks/core/notifications-stream';
import { queryClient } from '@/integrations/tanstack-query/root-provider';

export const Route = createFileRoute('/_app')({
  loader: async () => {
    queryClient.prefetchQuery(api.subscriptions.queryOptions.usage());

    const activeClinic = await queryClient.ensureQueryData(
      api.clinics.queryOptions.active()
    );

    if (activeClinic?.id) {
      queryClient.prefetchQuery(
        api.subscriptions.queryOptions.list(activeClinic.id)
      );
    }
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
