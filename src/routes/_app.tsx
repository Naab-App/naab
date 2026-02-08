import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { Outlet, createFileRoute } from '@tanstack/react-router';

import { Sidebar } from '@/components/pages/_app';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useNotificationsStream } from '@/hooks/core/notifications-stream';

export const Route = createFileRoute('/_app')({
  loader: async () => {
    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    // #region agent log
    fetch('http://127.0.0.1:7252/ingest/e708b8b2-a866-421d-8c08-d0328dbfe069',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'_app.tsx:LOADER',message:'_app loader session data',data:{organizationId,hasSession:!!session,hasSessionData:!!sessionData},hypothesisId:'A',timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    const userId = session?.data?.user?.id ?? null;

    const [activeClinic] = await Promise.all([
      queryClient.ensureQueryData(api.clinics.queryOptions.active()),
      queryClient.ensureQueryData(
        api.permissions.queryOptions.my({
          organizationId: organizationId!,
          userId
        })
      ),
      queryClient.ensureQueryData(api.branches.queryOptions.list())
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
