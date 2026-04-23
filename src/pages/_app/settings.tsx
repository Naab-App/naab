import { SettingsDialogs } from '@/components/dialogts/pages/_app/settings/settings-dialog/settings-dialogs';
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
      {' '}
      <div className="flex-1 min-h-0">
        {' '}
        <SettingsTabs
          settings={settings}
          profile={profile}
          clinic={clinic}
          currencyConversion={currencyConversion}
        />{' '}
      </div>{' '}
      <SettingsDialogs
        profile={profile}
        clinic={clinic}
        currencyConversion={currencyConversion}
      />
    </div>
  );
}
