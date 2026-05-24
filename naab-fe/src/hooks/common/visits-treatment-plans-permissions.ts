import { useMemo } from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import { buildVisitsTreatmentPlansPermissionState } from '@/utils/core/permissions/visits-treatment-plans-permissions';

export type VisitsTreatmentPlansPermissionsState = ReturnType<
  typeof buildVisitsTreatmentPlansPermissionState
>;

export function useVisitsTreatmentPlansPermissions(): VisitsTreatmentPlansPermissionsState {
  const { permissionsData, isPermissionsReady, dentistId } = usePermissions();

  return useMemo(
    () =>
      buildVisitsTreatmentPlansPermissionState(
        permissionsData,
        isPermissionsReady,
        dentistId
      ),
    [dentistId, isPermissionsReady, permissionsData]
  );
}
