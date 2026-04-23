import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';

export function usePermissions() {
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const permissionsData = useQuery(
    convexApi.clinicMembers.getContext,
    !activeClinic?.id ? 'skip' : {}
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
