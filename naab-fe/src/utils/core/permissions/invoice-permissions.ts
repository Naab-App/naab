import { PERMISSIONS } from '@/constants/core/permissions';
import {
  type PermissionData,
  hasPermission
} from '@/utils/core/permissions/permission-evaluator';

function isOwnDentistRecord(
  memberDentistId: string | null,
  recordDentistId: string | null | undefined
): boolean {
  return (
    !!memberDentistId &&
    !!recordDentistId &&
    memberDentistId === recordDentistId
  );
}

interface InvoicePermissionState {
  canView: boolean;
  canViewOwnScope: boolean;
  canViewAllScope: boolean;
  canDeleteForDentist: (recordDentistId: string | null | undefined) => boolean;
  canRefundForDentist: (recordDentistId: string | null | undefined) => boolean;
  canViewForDentist: (recordDentistId: string | null | undefined) => boolean;
}

export function buildInvoicePermissionState(
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean,
  memberDentistId: string | null
): InvoicePermissionState {
  if (!isPermissionsReady || !data) {
    return {
      canView: false,
      canViewOwnScope: false,
      canViewAllScope: false,
      canDeleteForDentist: () => false,
      canRefundForDentist: () => false,
      canViewForDentist: () => false
    };
  }

  const canViewOwnScope = hasPermission(data, PERMISSIONS.MY_INVOICES_READ);
  const canViewAllScope = hasPermission(data, PERMISSIONS.OTHER_INVOICES_READ);
  const canDeleteOwnScope = hasPermission(data, PERMISSIONS.MY_INVOICES_DELETE);
  const canDeleteAllScope = hasPermission(
    data,
    PERMISSIONS.OTHER_INVOICES_DELETE
  );
  const canRefundOwnScope = hasPermission(data, PERMISSIONS.MY_INVOICES_UPDATE);
  const canRefundAllScope = hasPermission(
    data,
    PERMISSIONS.OTHER_INVOICES_UPDATE
  );

  const resolveScopedAccess = (
    recordDentistId: string | null | undefined,
    ownScope: boolean,
    allScope: boolean
  ) => {
    if (allScope) {
      return true;
    }
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return ownScope;
    }

    return false;
  };

  return {
    canView: canViewOwnScope || canViewAllScope,
    canViewOwnScope,
    canViewAllScope,
    canDeleteForDentist: (recordDentistId) =>
      resolveScopedAccess(
        recordDentistId,
        canDeleteOwnScope,
        canDeleteAllScope
      ),
    canRefundForDentist: (recordDentistId) =>
      resolveScopedAccess(
        recordDentistId,
        canRefundOwnScope,
        canRefundAllScope
      ),
    canViewForDentist: (recordDentistId) =>
      resolveScopedAccess(recordDentistId, canViewOwnScope, canViewAllScope)
  };
}
