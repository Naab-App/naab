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

type DentistScopedChecker = (
  recordDentistId: string | null | undefined
) => boolean;

interface InvoicePermissionState {
  canDeleteForDentist: DentistScopedChecker;
  canRefundForDentist: DentistScopedChecker;
  canViewForDentist: DentistScopedChecker;
}

const DENIED_INVOICE_PERMISSIONS: InvoicePermissionState = {
  canDeleteForDentist: () => false,
  canRefundForDentist: () => false,
  canViewForDentist: () => false
};

function buildDentistScopedChecker(
  memberDentistId: string | null,
  ownScope: boolean,
  allScope: boolean
): DentistScopedChecker {
  return (recordDentistId) => {
    if (allScope) {
      return true;
    }
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return ownScope;
    }

    return false;
  };
}

export function buildInvoicePermissionState(
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean,
  memberDentistId: string | null
): InvoicePermissionState {
  if (!isPermissionsReady || !data) {
    return DENIED_INVOICE_PERMISSIONS;
  }

  return {
    canDeleteForDentist: buildDentistScopedChecker(
      memberDentistId,
      hasPermission(data, PERMISSIONS.MY_INVOICES_DELETE),
      hasPermission(data, PERMISSIONS.OTHER_INVOICES_DELETE)
    ),
    canRefundForDentist: buildDentistScopedChecker(
      memberDentistId,
      hasPermission(data, PERMISSIONS.MY_INVOICES_UPDATE),
      hasPermission(data, PERMISSIONS.OTHER_INVOICES_UPDATE)
    ),
    canViewForDentist: buildDentistScopedChecker(
      memberDentistId,
      hasPermission(data, PERMISSIONS.MY_INVOICES_READ),
      hasPermission(data, PERMISSIONS.OTHER_INVOICES_READ)
    )
  };
}
