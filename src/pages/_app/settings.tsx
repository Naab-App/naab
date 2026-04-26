import { Suspense, lazy } from 'react';
import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { usePermissions } from '@/hooks/common/permissions';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

const LazyEditNameDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/edit-name-dialog').then(
    (module) => ({
      default: module.EditNameDialog
    })
  )
);
const LazyDeleteAccountDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog').then(
    (module) => ({
      default: module.DeleteAccountDialog
    })
  )
);
const LazyPasswordDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog').then(
    (module) => ({
      default: module.PasswordDialog
    })
  )
);
const LazyEditClinicNameDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/edit-clinic-name-dialog').then(
    (module) => ({
      default: module.EditClinicNameDialog
    })
  )
);
const LazyTransferOwnershipDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog').then(
    (module) => ({
      default: module.TransferOwnershipDialog
    })
  )
);

export function SettingsPage() {
  const settings = useSettings();
  const profile = useProfile();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings({ isOwner });

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex-1 min-h-0">
        <SettingsTabs settings={settings} profile={profile} clinic={clinic} />
      </div>
      <Suspense fallback={null}>
        <LazyEditNameDialog profile={profile} />
        <LazyDeleteAccountDialog profile={profile} />
        <LazyPasswordDialog profile={profile} />
        <LazyEditClinicNameDialog clinic={clinic} />
        <LazyTransferOwnershipDialog clinic={clinic} />
      </Suspense>
    </div>
  );
}
