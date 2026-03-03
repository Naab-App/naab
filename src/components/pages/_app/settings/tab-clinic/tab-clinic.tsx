import { useTranslation } from 'react-i18next';
import { CurrencyConversionDialog } from '@/components/dialogts/pages/_app/settings/tab-clinic/currency-conversion-dialog';
import { EditClinicNameDialog } from '@/components/dialogts/pages/_app/settings/tab-clinic/edit-clinic-name-dialog';
import { TransferOwnershipDialog } from '@/components/dialogts/pages/_app/settings/tab-clinic/transfer-ownership-dialog';
import { ClinicLogo } from '@/components/pages/_app/settings/tab-clinic/clinic-logo';
import { CurrencyConversionRow } from '@/components/pages/_app/settings/tab-clinic/currency-conversion-row';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useCurrencyConversionSettings } from '@/hooks/pages/_app/settings/currency-conversion-settings';

const SHOW_PRICE_CONVERSION = false;

export function TabClinic() {
  const { t } = useTranslation();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings({ isOwner });
  const currencyConversion = useCurrencyConversionSettings();

  return (
    <div className="flex flex-col">
      <ClinicLogo clinic={clinic} />
      <ProfileRow
        label={t('settings.clinic.clinicName')}
        value={clinic.clinicData.name || '-'}
        action={
          isOwner
            ? {
                label: t('settings.clinic.change'),
                onClick: clinic.handleEditName
              }
            : undefined
        }
      />
      <ProfileRow
        label={t('settings.clinic.clinicId')}
        value={
          <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded">
            {clinic.clinicData.id.slice(0, 8)}...
            {clinic.clinicData.id.slice(-4)}
          </span>
        }
        action={{
          label: clinic.isIdCopied
            ? t('settings.clinic.copied')
            : t('settings.clinic.copy'),
          onClick: clinic.handleCopyId
        }}
      />
      {SHOW_PRICE_CONVERSION && (
        <CurrencyConversionRow currencyConversion={currencyConversion} />
      )}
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
            onClick: clinic.handleTransferOwnership,
            disabled: !clinic.hasEligibleOwners,
            disabledReason: clinic.transferDisabledReason,
            variant: 'outline'
          }}
        />
      )}
      <EditClinicNameDialog clinic={clinic} />
      <TransferOwnershipDialog
        isOpen={clinic.isTransferringOwnership}
        onClose={clinic.handleCloseTransferOwnership}
      />
      {SHOW_PRICE_CONVERSION && (
        <CurrencyConversionDialog currencyConversion={currencyConversion} />
      )}
    </div>
  );
}
