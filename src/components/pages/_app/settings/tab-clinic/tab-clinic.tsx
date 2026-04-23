import { useTranslation } from 'react-i18next';
import { ClinicLogo } from '@/components/pages/_app/settings/tab-clinic/clinic-logo';
import { CurrencyConversionRow } from '@/components/pages/_app/settings/tab-clinic/currency-conversion-row';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface TabClinicProps {
  clinic: ClinicSettingsHook;
  currencyConversion: CurrencyConversionSettingsHook;
}

export function TabClinic(props: TabClinicProps) {
  const { t } = useTranslation();
  const isOwner = props.currencyConversion.isOwner;

  return (
    <div className="flex flex-col">
      <ClinicLogo clinic={props.clinic} />
      <ProfileRow
        label={t('settings.clinic.clinicName')}
        value={props.clinic.clinicData.name || '-'}
        action={
          isOwner
            ? {
                label: t('settings.clinic.change'),
                onClick: props.clinic.handleEditName
              }
            : undefined
        }
      />
      <CurrencyConversionRow currencyConversion={props.currencyConversion} />
      {isOwner && (
        <ProfileRow
          label={t('settings.clinic.transferOwnership.label')}
          value={
            <span className="text-text-secondary text-sm">
              {t('settings.clinic.transferOwnership.description')}
            </span>
          }
          action={{
            label: t('settings.clinic.transferOwnership.action'),
            onClick: props.clinic.handleTransferOwnership,
            disabled: !props.clinic.hasEligibleOwners,
            disabledReason: props.clinic.transferDisabledReason,
            variant: 'outline'
          }}
        />
      )}
    </div>
  );
}
