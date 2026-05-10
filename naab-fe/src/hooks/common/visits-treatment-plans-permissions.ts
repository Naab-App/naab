import { useMemo } from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import { buildVisitsTreatmentPlansPermissionState } from '@/utils/core/visits-treatment-plans-permissions';

export type { VisitsTreatmentPlansPermissionState } from '@/utils/core/visits-treatment-plans-permissions';

export function useVisitsTreatmentPlansPermissions() {
  const permissions = usePermissions();

  return useMemo(
    () =>
      buildVisitsTreatmentPlansPermissionState(
        permissions.permissionsData,
        permissions.isPermissionsReady,
        permissions.dentistId ?? null
      ),
    [
      permissions.dentistId,
      permissions.isPermissionsReady,
      permissions.permissionsData
    ]
  );
}
