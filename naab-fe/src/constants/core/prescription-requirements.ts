import type { PermissionRequirement } from '@/@types/common/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';

export const PRESCRIPTIONS_VIEW_REQUIREMENT: PermissionRequirement = {
  anyOf: [
    PERMISSIONS.MY_PRESCRIPTIONS_READ,
    PERMISSIONS.OTHER_PRESCRIPTIONS_READ
  ]
};

export const PRESCRIPTION_CREATE_REQUIREMENT: PermissionRequirement = {
  permission: PERMISSIONS.PRESCRIPTIONS_CREATE
};

export const PRESCRIPTION_EDIT_REQUIREMENT: PermissionRequirement = {
  permission: PERMISSIONS.PRESCRIPTIONS_UPDATE
};
