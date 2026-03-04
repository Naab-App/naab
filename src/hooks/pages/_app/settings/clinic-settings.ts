import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useClinicLogoUpload } from '@/hooks/pages/_app/settings/clinic-logo-upload';

interface UseClinicSettingsOptions {
  isOwner: boolean;
}

export type ClinicSettingsHook = ReturnType<typeof useClinicSettings>;

export function useClinicSettings(options: UseClinicSettingsOptions) {
  const { t } = useTranslation();
  const [isEditingName, setIsEditingName] = useState(false);
  const [isTransferringOwnership, setIsTransferringOwnership] = useState(false);
  const [isIdCopied, setIsIdCopied] = useState(false);
  const copyIdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeClinicQuery = api.clinics.hooks.useGetActiveClinic();
  const clinic = activeClinicQuery.data;

  const eligibleOwnersQuery = api.clinics.hooks.useGetEligibleOwners({
    enabled: options.isOwner
  });
  const hasEligibleOwners =
    eligibleOwnersQuery.isLoading ||
    (eligibleOwnersQuery.data?.owners ?? []).length > 0;
  const transferDisabledReason = hasEligibleOwners
    ? null
    : t('settings.clinic.transferOwnership.noEligibleOwners');

  const clinicData = {
    id: clinic?.id ?? '',
    name: clinic?.name ?? '',
    slug: clinic?.slug ?? '',
    logo: clinic?.logo ?? null
  };

  const logoUpload = useClinicLogoUpload({
    clinicId: clinicData.id
  });

  useEffect(() => {
    return () => {
      if (copyIdTimeoutRef.current) {
        clearTimeout(copyIdTimeoutRef.current);
      }
    };
  }, []);

  const handleCopyId = useCallback(() => {
    if (clinicData.id) {
      navigator.clipboard.writeText(clinicData.id);
      toast.success(t('settings.clinic.idCopied'));
      setIsIdCopied(true);
      if (copyIdTimeoutRef.current) {
        clearTimeout(copyIdTimeoutRef.current);
      }
      copyIdTimeoutRef.current = setTimeout(() => {
        setIsIdCopied(false);
      }, 2000);
    }
  }, [clinicData.id, t]);

  const handleEditName = useCallback(() => {
    setIsEditingName(true);
  }, []);

  const handleCloseEditName = useCallback(() => {
    setIsEditingName(false);
  }, []);

  const handleTransferOwnership = useCallback(() => {
    setIsTransferringOwnership(true);
  }, []);

  const handleCloseTransferOwnership = useCallback(() => {
    setIsTransferringOwnership(false);
  }, []);

  return {
    clinicData,
    logoUpload,
    isEditingName,
    isTransferringOwnership,
    isIdCopied,
    hasEligibleOwners,
    transferDisabledReason,
    handleCopyId,
    handleEditName,
    handleCloseEditName,
    handleTransferOwnership,
    handleCloseTransferOwnership
  };
}
