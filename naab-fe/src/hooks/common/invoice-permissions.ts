import { useMemo } from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import { buildInvoicePermissionState } from '@/utils/core/invoice-permissions';

export type { InvoicePermissionState } from '@/utils/core/invoice-permissions';

export function useInvoicePermissions() {
  const permissions = usePermissions();

  return useMemo(
    () =>
      buildInvoicePermissionState(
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
