import { PERMISSIONS } from '@/constants/core/permissions';
import {
  type PermissionData,
  hasAllPermission,
  hasPermission
} from '@/utils/core/permissions/permission-evaluator';

const MY_VIEW_PAIR = [
  PERMISSIONS.MY_VISITS_READ,
  PERMISSIONS.MY_TREATMENT_PLANS_READ
] as const;

const OTHER_VIEW_PAIR = [
  PERMISSIONS.OTHER_VISITS_READ,
  PERMISSIONS.OTHER_TREATMENT_PLANS_READ
] as const;

const MY_CREATE_EDIT_BUNDLE = [
  PERMISSIONS.MY_VISITS_CREATE,
  PERMISSIONS.MY_VISITS_UPDATE,
  PERMISSIONS.MY_TREATMENT_PLANS_CREATE,
  PERMISSIONS.MY_TREATMENT_PLANS_UPDATE
] as const;

const OTHER_CREATE_EDIT_BUNDLE = [
  PERMISSIONS.OTHER_VISITS_CREATE,
  PERMISSIONS.OTHER_VISITS_UPDATE,
  PERMISSIONS.OTHER_TREATMENT_PLANS_CREATE,
  PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE
] as const;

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

function resolveForDentist(
  memberDentistId: string | null,
  recordDentistId: string | null | undefined,
  ownPermission: boolean,
  otherPermission: boolean
): boolean {
  if (!recordDentistId) {
    return false;
  }
  if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
    return ownPermission;
  }

  return otherPermission;
}

interface VisitsTreatmentPlansPermissionState {
  canView: boolean;
  canViewOwnScope: boolean;
  canViewAllScope: boolean;
  canCreateEditOwn: boolean;
  canCreateEditAll: boolean;
  canCreateEditForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canMutateVisitForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canDeleteVisitForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canMutateTreatmentPlanForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canDeleteTreatmentPlanForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canChangeAssignedDentist: boolean;
}

const EMPTY_STATE: VisitsTreatmentPlansPermissionState = {
  canView: false,
  canViewOwnScope: false,
  canViewAllScope: false,
  canCreateEditOwn: false,
  canCreateEditAll: false,
  canCreateEditForDentist: () => false,
  canMutateVisitForDentist: () => false,
  canDeleteVisitForDentist: () => false,
  canMutateTreatmentPlanForDentist: () => false,
  canDeleteTreatmentPlanForDentist: () => false,
  canChangeAssignedDentist: false
};

export function buildVisitsTreatmentPlansPermissionState(
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean,
  memberDentistId: string | null
): VisitsTreatmentPlansPermissionState {
  if (!isPermissionsReady || !data) {
    return EMPTY_STATE;
  }

  const canViewOwnScope = hasAllPermission(data, MY_VIEW_PAIR);
  const canViewAllScope = hasAllPermission(data, OTHER_VIEW_PAIR);
  const canView = canViewOwnScope || canViewAllScope;

  const canCreateEditOwn = hasAllPermission(data, MY_CREATE_EDIT_BUNDLE);
  const canCreateEditAll = hasAllPermission(data, OTHER_CREATE_EDIT_BUNDLE);

  const canVisitUpdateOwn = hasPermission(data, PERMISSIONS.MY_VISITS_UPDATE);
  const canVisitUpdateOther = hasPermission(
    data,
    PERMISSIONS.OTHER_VISITS_UPDATE
  );
  const canVisitDeleteOwn = hasPermission(data, PERMISSIONS.MY_VISITS_DELETE);
  const canVisitDeleteOther = hasPermission(
    data,
    PERMISSIONS.OTHER_VISITS_DELETE
  );

  const canPlanUpdateOwn = hasPermission(
    data,
    PERMISSIONS.MY_TREATMENT_PLANS_UPDATE
  );
  const canPlanUpdateOther = hasPermission(
    data,
    PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE
  );
  const canPlanDeleteOwn = hasPermission(
    data,
    PERMISSIONS.MY_TREATMENT_PLANS_DELETE
  );
  const canPlanDeleteOther = hasPermission(
    data,
    PERMISSIONS.OTHER_TREATMENT_PLANS_DELETE
  );
  const canPlanCreateOwn = hasPermission(
    data,
    PERMISSIONS.MY_TREATMENT_PLANS_CREATE
  );
  const canPlanCreateOther = hasPermission(
    data,
    PERMISSIONS.OTHER_TREATMENT_PLANS_CREATE
  );

  const canPlanMutateOwn = canPlanCreateOwn || canPlanUpdateOwn;
  const canPlanMutateOther = canPlanCreateOther || canPlanUpdateOther;

  const forDentist = (
    recordDentistId: string | null | undefined,
    ownPermission: boolean,
    otherPermission: boolean
  ) => resolveForDentist(memberDentistId, recordDentistId, ownPermission, otherPermission);

  return {
    canView,
    canViewOwnScope,
    canViewAllScope,
    canCreateEditOwn,
    canCreateEditAll,
    canCreateEditForDentist: (recordDentistId) =>
      forDentist(recordDentistId, canCreateEditOwn, canCreateEditAll),
    canMutateVisitForDentist: (recordDentistId) =>
      forDentist(recordDentistId, canVisitUpdateOwn, canVisitUpdateOther),
    canDeleteVisitForDentist: (recordDentistId) =>
      forDentist(recordDentistId, canVisitDeleteOwn, canVisitDeleteOther),
    canMutateTreatmentPlanForDentist: (recordDentistId) =>
      forDentist(recordDentistId, canPlanMutateOwn, canPlanMutateOther),
    canDeleteTreatmentPlanForDentist: (recordDentistId) =>
      forDentist(recordDentistId, canPlanDeleteOwn, canPlanDeleteOther),
    canChangeAssignedDentist: canCreateEditAll
  };
}
