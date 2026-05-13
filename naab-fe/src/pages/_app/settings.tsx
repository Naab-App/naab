import { EditClinicNameDialog } from '@/components/dialogts/pages/_app/settings/edit-clinic-name-dialog';
import { EditNameDialog } from '@/components/dialogts/pages/_app/settings/edit-name-dialog';
import { DeleteAccountDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog';
import { PasswordDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog';
import { TransferOwnershipDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog';
import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { usePermissions } from '@/hooks/common/permissions';
import { useBilling } from '@/hooks/pages/_app/settings/billing';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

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
      <EditNameDialog profile={profile} />
      <DeleteAccountDialog profile={profile} />
      <PasswordDialog profile={profile} />
      <EditClinicNameDialog clinic={clinic} />
      <TransferOwnershipDialog clinic={clinic} />
    </div>
  );
}
