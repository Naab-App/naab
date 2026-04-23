import { CurrencyConversionDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/currency-conversion-dialog';
import { DeleteAccountDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog';
import { EditClinicNameDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/edit-clinic-name-dialog';
import { EditNameDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/edit-name-dialog';
import { PasswordDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog';
import { TransferOwnershipDialog } from '@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface SettingsDialogsProps {
  profile: ProfileHook;
  clinic: ClinicSettingsHook;
  currencyConversion: CurrencyConversionSettingsHook;
}

export function SettingsDialogs(props: SettingsDialogsProps) {
  return (
    <>
      <EditNameDialog profile={props.profile} />
      <DeleteAccountDialog profile={props.profile} />
      <PasswordDialog profile={props.profile} />
      <EditClinicNameDialog clinic={props.clinic} />
      <TransferOwnershipDialog clinic={props.clinic} />
      <CurrencyConversionDialog currencyConversion={props.currencyConversion} />
    </>
  );
}
