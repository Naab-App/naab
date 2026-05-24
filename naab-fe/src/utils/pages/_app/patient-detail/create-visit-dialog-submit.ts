import type { CreateVisitDialogFormSchema } from '@/schemas/pages/_app/patient-detail/create-visit-dialog';
import type {
  CreateVisitDialogOpenOptions,
  CreateVisitDialogPatient
} from '@/stores/dialogs/store';

interface CreateVisitDialogPatientListItem {
  id: string;
  fullName?: string;
}

export function resolveCreateVisitTitle(
  values: CreateVisitDialogFormSchema,
  openOptions: CreateVisitDialogOpenOptions | null | undefined,
  defaultPatient: CreateVisitDialogPatient | null | undefined
): string | null {
  return (
    values.title?.trim() ||
    openOptions?.patient?.fullName?.trim() ||
    defaultPatient?.fullName?.trim() ||
    null
  );
}

export function resolveOptimisticVisitPatientName(options: {
  createTitle: string | null;
  openOptions: CreateVisitDialogOpenOptions | null | undefined;
  defaultPatient: CreateVisitDialogPatient | null | undefined;
  patientId: string;
  patientItems: CreateVisitDialogPatientListItem[];
}): string {
  return (
    options.createTitle ??
    options.openOptions?.patient?.fullName?.trim() ??
    options.defaultPatient?.fullName?.trim() ??
    options.patientItems
      .find((patient) => patient.id === options.patientId)
      ?.fullName?.trim() ??
    ''
  );
}
