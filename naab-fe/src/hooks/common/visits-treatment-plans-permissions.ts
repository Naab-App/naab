import { useMemo } from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import { buildVisitsTreatmentPlansPermissionState } from '@/utils/core/permissions/visits-treatment-plans-permissions';

export function useVisitsTreatmentPlansPermissions() {
  const { permissionsData, isPermissionsReady, dentistId } = usePermissions();

  return useMemo(
    () =>
      buildVisitsTreatmentPlansPermissionState(
        permissionsData,
        isPermissionsReady,
        dentistId ?? null
      ),
    [dentistId, isPermissionsReady, permissionsData]
  );
}
