import { useEffect } from 'react';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import { Outlet, createFileRoute, useRouter } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { ADMIN_LINKS } from '@/constants/core/navigation-links';
import { useAuthStore } from '@/stores/auth';
import {
  resetRouteCacheWarmup,
  startRouteCacheWarmup
} from '@/utils/core/loaders/route-cache-warmup';
import { startRouteCodeWarmup } from '@/utils/core/route-code-warmup';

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
  const cachedAuthSession = getCachedConvexAuthSession();
  const sessionUserId =
    session.data?.user.id ?? cachedAuthSession?.user?.id ?? null;
  const routeCacheWarmupKey = !sessionUserId
    ? null
    : [
        sessionUserId,
        session.data?.session.activeOrganizationId ?? 'no-organization'
      ].join(':');

  useEffect(() => {
    if (isLoggingOut) {
      resetRouteCacheWarmup();

      return;
    }

    startRouteCodeWarmup(router);

    if (!routeCacheWarmupKey) {
      resetRouteCacheWarmup();

      return;
    }

    startRouteCacheWarmup(router, routeCacheWarmupKey);
  }, [isLoggingOut, routeCacheWarmupKey, router]);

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
