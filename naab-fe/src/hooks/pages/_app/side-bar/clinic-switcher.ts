import { useCallback, useEffect, useState } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  CLINIC_SWITCHER_ICON_TRANSITION,
  resolveClinicBranchCount,
  shouldLoadClinicBranchCollection
} from '@/hooks/pages/_app/side-bar/clinic-switcher.logic';

type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ClinicSwitcherHook = ReturnType<typeof useClinicSwitcher>;

export function useClinicSwitcher() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;
  const shouldLoadBranchCollection = shouldLoadClinicBranchCollection(activeClinic);
  const branchesQuery = branchesHooks.useGetBranchCollection(
    activeClinic?.id ? { clinicId: activeClinic.id } : undefined,
    { enabled: shouldLoadBranchCollection }
  );
  const [clinicImageLoadingStatus, setClinicImageLoadingStatus] =
    useState<AvatarImageLoadingStatus>('error');

  const handleSwitchClinic = useCallback(() => {
    navigate({ to: '/select-clinic' });
  }, [navigate]);

  const isActiveClinicLoading = activeClinicQuery.isPending;
  const branchCount = resolveClinicBranchCount(
    activeClinic,
    branchesQuery.data
  );
  const isBranchCountLoading =
    shouldLoadBranchCollection && branchesQuery.isPending;
  const shouldShowClinicImageSkeleton =
    !!activeClinic?.logo &&
    clinicImageLoadingStatus !== 'loaded' &&
    clinicImageLoadingStatus !== 'error';

  useEffect(() => {
    setClinicImageLoadingStatus(activeClinic?.logo ? 'idle' : 'error');
  }, [activeClinic?.logo]);

  return {
    t,
    activeClinic,
    isActiveClinicLoading,
    branchCount,
    isBranchCountLoading,
    shouldShowClinicImageSkeleton,
    clinicImageLoadingStatus,
    setClinicImageLoadingStatus,
    iconTransition: CLINIC_SWITCHER_ICON_TRANSITION,
    handleSwitchClinic
  };
}
