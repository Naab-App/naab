import { useEffect, useState } from 'react';
import { api } from '@/api';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { usePrefetchRoute } from '@/hooks/common/use-prefetch-route';
import { useUserPreferencesStore } from '@/stores/user-preferences';

type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ClinicSwitcherHook = ReturnType<typeof useClinicSwitcher>;

export function useClinicSwitcher() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefetchRoute = usePrefetchRoute();
  const activeClinicQuery = api.clinics.hooks.useGetActiveClinic();
  const branchesQuery = api.branches.hooks.useGetBranches();
  const [clinicImageLoadingStatus, setClinicImageLoadingStatus] =
    useState<AvatarImageLoadingStatus>('error');
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const iconTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };

  const handleSwitchClinic = () => {
    prefetchRoute('/select-clinic');
    navigate({ to: '/select-clinic' });
  };

  const handlePrefetchSelectClinic = () => {
    prefetchRoute('/select-clinic');
  };

  const activeClinic = activeClinicQuery.data;
  const isActiveClinicLoading = activeClinicQuery.isLoading && !activeClinic;
  const branchCount = branchesQuery.data?.meta.total ?? 0;
  const isBranchCountLoading = branchesQuery.isLoading && !branchesQuery.data;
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
    handleSwitchClinic,
    handlePrefetchSelectClinic
  };
}
