import { authKeys, getSessionFn } from '@/api/auth';
import { myPermissionsQueryOptions } from '@/api/permissions';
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
