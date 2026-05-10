import type { PermissionRequirement } from '@/@types/common/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';

export const INVOICES_VIEW_REQUIREMENT: PermissionRequirement = {
  anyOf: [PERMISSIONS.MY_INVOICES_READ, PERMISSIONS.OTHER_INVOICES_READ]
};

export const INVOICES_REFUND_REQUIREMENT: PermissionRequirement = {
  satisfyAnyGroup: [
    [PERMISSIONS.MY_INVOICES_UPDATE],
    [PERMISSIONS.OTHER_INVOICES_UPDATE],
    [PERMISSIONS.MY_INVOICES_DELETE],
    [PERMISSIONS.OTHER_INVOICES_DELETE]
  ]
};
