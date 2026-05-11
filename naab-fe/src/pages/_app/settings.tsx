import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { usePermissions } from '@/hooks/common/permissions';
import { useBilling } from '@/hooks/pages/_app/settings/billing';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

const loadEditNameDialogModule = () =>
  import('@/components/dialogts/pages/_app/settings/tab-profile/edit-name-dialog');

const loadDeleteAccountDialogModule = () =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog');

const loadPasswordDialogModule = () =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog');

const loadEditClinicNameDialogModule = () =>
  import('@/components/dialogts/pages/_app/settings/tab-clinic/edit-clinic-name-dialog');

const loadTransferOwnershipDialogModule = () =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog');

const LazyEditNameDialog = lazy(() =>
  loadEditNameDialogModule().then((module) => ({
    default: module.EditNameDialog
  }))
);
const LazyDeleteAccountDialog = lazy(() =>
  loadDeleteAccountDialogModule().then((module) => ({
    default: module.DeleteAccountDialog
  }))
);
const LazyPasswordDialog = lazy(() =>
  loadPasswordDialogModule().then((module) => ({
    default: module.PasswordDialog
  }))
);
const LazyEditClinicNameDialog = lazy(() =>
  loadEditClinicNameDialogModule().then((module) => ({
    default: module.EditClinicNameDialog
  }))
);
const LazyTransferOwnershipDialog = lazy(() =>
  loadTransferOwnershipDialogModule().then((module) => ({
    default: module.TransferOwnershipDialog
  }))
);

export function SettingsPage() {
  const settings = useSettings();
  const profile = useProfile();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings({ isOwner });
  const billing = useBilling({ enabled: settings.canAccessBilling });

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex-1 min-h-0">
        <SettingsTabs
          settings={settings}
          profile={profile}
          clinic={clinic}
          billing={billing}
        />
      </div>
      <DeferredLazyRender
        isOpen={profile.editNameDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadEditNameDialogModule}
        warmMountAfterIdle
      >
        <LazyEditNameDialog profile={profile} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={profile.deleteAccountDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteAccountDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteAccountDialog profile={profile} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={profile.passwordDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadPasswordDialogModule}
        warmMountAfterIdle
      >
        <LazyPasswordDialog profile={profile} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={clinic.editNameDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadEditClinicNameDialogModule}
        warmMountAfterIdle
      >
        <LazyEditClinicNameDialog clinic={clinic} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={clinic.transferOwnershipDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadTransferOwnershipDialogModule}
        warmMountAfterIdle
      >
        <LazyTransferOwnershipDialog clinic={clinic} />
      </DeferredLazyRender>
    </div>
  );
}
