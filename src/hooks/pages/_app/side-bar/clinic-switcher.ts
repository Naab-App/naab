import { useEffect, useState } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useUserPreferencesStore } from '@/stores/user-preferences';

type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ClinicSwitcherHook = ReturnType<typeof useClinicSwitcher>;

export function useClinicSwitcher() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;
  const branchesQuery = branchesHooks.useGetBranchCollection(
    activeClinic?.id ? { clinicId: activeClinic.id } : undefined,
    { enabled: !!activeClinic?.id }
  );
  const [clinicImageLoadingStatus, setClinicImageLoadingStatus] =
    useState<AvatarImageLoadingStatus>('error');
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const iconTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };

  const handleSwitchClinic = () => {
    navigate({ to: '/select-clinic' });
  };

  const isActiveClinicLoading = activeClinicQuery.isPending;
  const branchCount = branchesQuery.data?.length ?? 0;
  const isBranchCountLoading = !!activeClinic?.id && branchesQuery.isPending;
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
    iconTransition,
    handleSwitchClinic
  };
}
