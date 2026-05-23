import { usePermissions } from '@/hooks/common/permissions';
import { buildInvoicePermissionState } from '@/utils/core/permissions/invoice-permissions';
import type { PermissionData } from '@/utils/core/permissions/permission-evaluator';

export function useInvoicePermissions() {
  const { permissionsData, isPermissionsReady, dentistId } = usePermissions();

  return buildInvoicePermissionState(
    permissionsData as PermissionData | null | undefined,
    isPermissionsReady,
    dentistId
  );
}
