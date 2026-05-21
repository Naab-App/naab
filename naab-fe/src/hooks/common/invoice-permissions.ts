import { useMemo } from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import { buildInvoicePermissionState } from '@/utils/core/permissions/invoice-permissions';

export function useInvoicePermissions() {
  const { permissionsData, isPermissionsReady, dentistId } = usePermissions();

  return useMemo(
    () =>
      buildInvoicePermissionState(
        permissionsData,
        isPermissionsReady,
        dentistId ?? null
      ),
    [dentistId, isPermissionsReady, permissionsData]
  );
}
