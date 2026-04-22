import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from 'convex/react';

export function usePermissions() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const permissionsData = useQuery(
    convexApi.clinicMembers.getContext,
    convexAuthedQuerySkip || !activeClinic?.id
      ? 'skip'
      : { clinicId: activeClinic.id }
  );

  const canUsePermissions = !!permissionsData;
  const isOwner = canUsePermissions
    ? (permissionsData?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsData?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsData as { dentistId?: string | null })?.dentistId ?? null)
    : null;
  const isDentist = dentistId !== null;
  const commissionRate = canUsePermissions
    ? ((permissionsData as { commissionRate?: number })?.commissionRate ?? 0)
    : 0;

  const isPermissionsReady =
    !convexAuthedQuerySkip &&
    activeClinic !== undefined &&
    activeClinic !== null &&
    permissionsData !== undefined;

  return {
    permissionsData,
    role,
    isOwner,
    dentistId,
    isDentist,
    commissionRate,
    isPermissionsReady
  };
}
