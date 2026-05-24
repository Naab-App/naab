import { useTranslation } from 'react-i18next';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';

interface UseTabClinicOptions {
  clinic: ClinicSettingsHook;
}

export function useTabClinic(options: UseTabClinicOptions) {
  const { t } = useTranslation();

  return {
    t,
    clinic: options.clinic,
    isOwner: options.clinic.isOwner,
    clinicNameLabel: t('settings.clinic.clinicName'),
    changeLabel: t('settings.clinic.change'),
    transferOwnership: {
      label: t('settings.clinic.transferOwnership.label'),
      description: t('settings.clinic.transferOwnership.description'),
      action: t('settings.clinic.transferOwnership.action')
    },
    defaultBranchFilter: {
      label: t('settings.clinic.defaultBranchFilter.label'),
      description: t('settings.clinic.defaultBranchFilter.description'),
      placeholder: t('settings.clinic.defaultBranchFilter.placeholder'),
      allBranches: t('settings.clinic.defaultBranchFilter.allBranches')
    }
  };
}
