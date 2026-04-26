import { CurrencyConversionDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/currency-conversion-dialog';
import { DeleteAccountDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog';
import { EditClinicNameDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/edit-clinic-name-dialog';
import { EditNameDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/edit-name-dialog';
import { PasswordDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog';
import { TransferOwnershipDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog';
import { TwoFactorDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/two-factor-dialog';
import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { usePermissions } from '@/hooks/common/permissions';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useCurrencyConversionSettings } from '@/hooks/pages/_app/settings/currency-conversion-settings';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

export function SettingsPage() {
  const settings = useSettings();
  const profile = useProfile();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings({ isOwner });
  const currencyConversion = useCurrencyConversionSettings({ isOwner });

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex-1 min-h-0">
        <SettingsTabs
          settings={settings}
          profile={profile}
          clinic={clinic}
          currencyConversion={currencyConversion}
        />
      </div>
      <EditNameDialog profile={profile} />
      <DeleteAccountDialog profile={profile} />
      <PasswordDialog profile={profile} />
      <TwoFactorDialog profile={profile} />
      <EditClinicNameDialog clinic={clinic} />
      <TransferOwnershipDialog clinic={clinic} />
      <CurrencyConversionDialog currencyConversion={currencyConversion} />
    </div>
  );
}
