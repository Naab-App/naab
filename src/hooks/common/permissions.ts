import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';

export function usePermissions() {
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const permissionsQuery = staffHooks.useGetStaffContext({
    enabled: !!activeClinic?.id
  });
  const permissionsData = permissionsQuery.data;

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
