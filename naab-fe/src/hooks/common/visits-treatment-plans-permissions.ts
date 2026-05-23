import { usePermissions } from '@/hooks/common/permissions';
import { buildVisitsTreatmentPlansPermissionState } from '@/utils/core/permissions/visits-treatment-plans-permissions';

export function useVisitsTreatmentPlansPermissions() {
  const { permissionsData, isPermissionsReady, dentistId } = usePermissions();

  return buildVisitsTreatmentPlansPermissionState(
    permissionsData,
    isPermissionsReady,
    dentistId
  );
}
