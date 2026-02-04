import { useTranslation } from 'react-i18next';

import { ClinicLogo } from './clinic-logo';
import { EditClinicNameDialog } from './edit-clinic-name-dialog';
import { TransferOwnershipDialog } from './transfer-ownership-dialog';
import { ProfileRow } from '../tab-profile/profile-row';
import { usePermissions } from '@/hooks/common';
import { useClinicSettings } from '@/hooks/pages/_app/settings/clinic-settings';

export function TabClinic() {
  const { t } = useTranslation();
  const { isOwner } = usePermissions();
  const clinic = useClinicSettings();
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
      <ProfileRow
        label={t('settings.clinic.slug')}
        value={
          <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded">
            {clinic.clinicData.slug || '-'}
          </span>
        }
      />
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
    </div>
  );
}
