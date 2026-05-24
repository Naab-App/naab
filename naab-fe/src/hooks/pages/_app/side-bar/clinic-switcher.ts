import { useEffect, useState } from 'react';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

type AvatarImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type ClinicSwitcherHook = ReturnType<typeof useClinicSwitcher>;

type BranchCountClinic = Pick<
  NonNullable<ActiveClinicResponse>,
  'branchesCount'
>;

function resolveClinicBranchCount(
  activeClinic: BranchCountClinic | null | undefined,
  branches: BranchCollectionResponse | undefined
) {
  return typeof activeClinic?.branchesCount === 'number'
    ? activeClinic.branchesCount
    : (branches?.length ?? 0);
}

export function useClinicSwitcher() {
  const { t } = useTranslation();
  const { bindPress } = useMouseImmediatePress();
  const navigate = useNavigate();
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;
  const shouldLoadBranchCollection =
    !!activeClinic?.id && typeof activeClinic.branchesCount !== 'number';
  const branchesQuery = branchesHooks.useGetBranchCollection(
    activeClinic?.id ? { clinicId: activeClinic.id } : undefined,
    { enabled: shouldLoadBranchCollection }
  );
  const [clinicImageLoadingStatus, setClinicImageLoadingStatus] =
    useState<AvatarImageLoadingStatus>('error');
  const iconTransition = { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };

  const handleSwitchClinic = () => {
    navigate({ to: '/select-clinic' });
  };
  const switchClinicPress = bindPress(handleSwitchClinic);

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
    iconTransition,
    handleSwitchClinic,
    switchClinicPress
  };
}
