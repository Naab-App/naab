import type { VisitsTreatmentPlansPermissionsState } from '@/hooks/common/visits-treatment-plans-permissions';

export function canPatientRowAddVisit(options: {
  isPermissionsReady: boolean;
  visitsTreatmentPlansPermissions: VisitsTreatmentPlansPermissionsState;
  patientPrimaryDentistId: string | null;
  currentUserDentistId: string | null;
}): boolean {
  const preferredDentistId =
    options.patientPrimaryDentistId ?? options.currentUserDentistId ?? null;

  return (
    options.isPermissionsReady &&
    options.visitsTreatmentPlansPermissions.canView &&
    !!preferredDentistId &&
    options.visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredDentistId
    )
  );
}
