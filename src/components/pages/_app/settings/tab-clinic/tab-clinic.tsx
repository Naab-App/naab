import { useTranslation } from 'react-i18next';

import { usePermissions } from '@/hooks/common';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';
import { useCurrencyConversionSettings } from '@/hooks/pages/_app/settings/currency-conversion-settings';

import { ProfileRow } from '../tab-profile/profile-row';
import { ClinicLogo } from './clinic-logo';
import { CurrencyConversionDialog } from './currency-conversion-dialog';
import { CurrencyConversionRow } from './currency-conversion-row';
import { EditClinicNameDialog } from './edit-clinic-name-dialog';
import { TransferOwnershipDialog } from './transfer-ownership-dialog';

export function TabClinic() {
  const { t } = useTranslation();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings({ isOwner });
  const currencyConversion = useCurrencyConversionSettings();

  return (
    <div className="flex flex-col">
      <ClinicLogo
        logo={clinic.clinicData.logo}
        name={clinic.clinicData.name}
        logoUpload={clinic.logoUpload}
      />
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
      <CurrencyConversionRow currencyConversion={currencyConversion} />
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
      <EditClinicNameDialog
        isOpen={clinic.isEditingName}
        onClose={clinic.handleCloseEditName}
        currentName={clinic.clinicData.name}
      />
      <TransferOwnershipDialog
        isOpen={clinic.isTransferringOwnership}
        onClose={clinic.handleCloseTransferOwnership}
      />
      <CurrencyConversionDialog currencyConversion={currencyConversion} />
    </div>
  );
}
