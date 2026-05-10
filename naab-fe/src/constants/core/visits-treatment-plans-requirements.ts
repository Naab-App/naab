import type { PermissionRequirement } from '@/@types/common/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';

/** Calendar / reservations: own read pair OR all read pair. */
export const VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT: PermissionRequirement = {
  satisfyAnyGroup: [
    [PERMISSIONS.MY_VISITS_READ, PERMISSIONS.MY_TREATMENT_PLANS_READ],
    [PERMISSIONS.OTHER_VISITS_READ, PERMISSIONS.OTHER_TREATMENT_PLANS_READ]
  ]
};
