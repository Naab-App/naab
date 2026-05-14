import { useEffect } from 'react';
import { useSession } from '@/lib/convex/data/auth';
import { Outlet, createFileRoute, useRouter } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { ADMIN_LINKS } from '@/constants/core/navigation-links';
import { useAuthStore } from '@/stores/auth';
import { startRouteCodeWarmup } from '@/utils/core/route-code-warmup';
import {
  resetRouteDataWarmup,
  startRouteDataWarmup
} from '@/utils/core/route-data-warmup';

const ADMIN_LINK_CONFIGS = {
  patientLinks: ADMIN_LINKS,
  clinicLinks: [],
  settingsLinks: []
};

export const Route = createFileRoute('/_admin')({
  errorComponent: false,
  component: RouteComponent
});

function RouteComponent() {
  const router = useRouter();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const session = useSession();
  const routeDataWarmupKey =
    session.isPending || !session.data?.user.id
      ? null
      : [
          session.data.user.id,
          session.data.session.activeOrganizationId ?? 'no-organization'
        ].join(':');

  useEffect(() => {
    if (isLoggingOut) {
      resetRouteDataWarmup();

      return;
    }

    startRouteCodeWarmup(router);

    if (!routeDataWarmupKey) {
      resetRouteDataWarmup();

      return;
    }

    startRouteDataWarmup(router, routeDataWarmupKey, {
      includeSuperAdminWarmupRoutes:
        session.data != null && session.data.user.isSuperAdmin === true
    });
  }, [
    isLoggingOut,
    routeDataWarmupKey,
    router,
    session.data?.user.isSuperAdmin
  ]);

  return (
    <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
      <Sidebar
        linkConfigs={ADMIN_LINK_CONFIGS}
        showGlobalSearch={false}
        showClinicSwitcher={false}
        showSuperAdminModeSwitch={false}
        showUserModeSwitch
        showUpgradeReminder={false}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
        <AppHeader
          showNotifications={false}
          showSwitchClinic={false}
          userRoleOverride="superAdmin"
        />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
