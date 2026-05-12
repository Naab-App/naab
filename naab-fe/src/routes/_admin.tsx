import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { ADMIN_LINKS } from '@/constants/core/navigation-links';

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
