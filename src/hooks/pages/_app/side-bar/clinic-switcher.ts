import { useEffect, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useNavigate } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { useUserPreferencesStore } from '@/stores/user-preferences';

type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ClinicSwitcherHook = ReturnType<typeof useClinicSwitcher>;

export function useClinicSwitcher() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const branches = useQuery(
    convexApi.branches.list,
    convexAuthedQuerySkip || !activeClinic?.id
      ? 'skip'
      : { clinicId: activeClinic.id }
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

  const isActiveClinicLoading =
    !convexAuthedQuerySkip && activeClinic === undefined;
  const branchCount = branches?.length ?? 0;
  const isBranchCountLoading =
    !convexAuthedQuerySkip &&
    Boolean(activeClinic?.id) &&
    branches === undefined;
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
