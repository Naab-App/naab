import { PERMISSIONS } from '@/constants/core/permissions';
import {
  type PermissionData,
  hasAllPermission,
  hasPermission
} from '@/utils/core/permission-evaluator';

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

export interface VisitsTreatmentPlansPermissionState {
  canView: boolean;
  canViewOwnScope: boolean;
  canViewAllScope: boolean;
  canCreateEditOwn: boolean;
  canCreateEditAll: boolean;
  canCreateEditForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  /** Visit + tooth/stock edits for a visit assigned to this dentist */
  canMutateVisitForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canDeleteVisitForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  /** Treatment plan create/update/delete for plan owner dentist */
  canMutateTreatmentPlanForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  canDeleteTreatmentPlanForDentist: (
    recordDentistId: string | null | undefined
  ) => boolean;
  /** Re-assign visit/plan to another dentist (Convex `other_*` path) */
  canChangeAssignedDentist: boolean;
}

export function buildVisitsTreatmentPlansPermissionState(
  data: PermissionData | null | undefined,
  isPermissionsReady: boolean,
  memberDentistId: string | null
): VisitsTreatmentPlansPermissionState {
  if (!isPermissionsReady || !data) {
    return {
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

  const canCreateEditForDentist = (
    recordDentistId: string | null | undefined
  ): boolean => {
    if (!recordDentistId) return false;
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return canCreateEditOwn;
    }

    return canCreateEditAll;
  };

  const canMutateVisitForDentist = (
    recordDentistId: string | null | undefined
  ): boolean => {
    if (!recordDentistId) return false;
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return canVisitUpdateOwn;
    }

    return canVisitUpdateOther;
  };

  const canDeleteVisitForDentist = (
    recordDentistId: string | null | undefined
  ): boolean => {
    if (!recordDentistId) return false;
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return canVisitDeleteOwn;
    }

    return canVisitDeleteOther;
  };

  const canMutateTreatmentPlanForDentist = (
    recordDentistId: string | null | undefined
  ): boolean => {
    if (!recordDentistId) return false;
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return canPlanCreateOwn || canPlanUpdateOwn;
    }

    return canPlanCreateOther || canPlanUpdateOther;
  };

  const canDeleteTreatmentPlanForDentist = (
    recordDentistId: string | null | undefined
  ): boolean => {
    if (!recordDentistId) return false;
    if (isOwnDentistRecord(memberDentistId, recordDentistId)) {
      return canPlanDeleteOwn;
    }

    return canPlanDeleteOther;
  };

  return {
    canView,
    canViewOwnScope,
    canViewAllScope,
    canCreateEditOwn,
    canCreateEditAll,
    canCreateEditForDentist,
    canMutateVisitForDentist,
    canDeleteVisitForDentist,
    canMutateTreatmentPlanForDentist,
    canDeleteTreatmentPlanForDentist,
    canChangeAssignedDentist: canCreateEditAll
  };
}
