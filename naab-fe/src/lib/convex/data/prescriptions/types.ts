import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type PrescriptionResponse = FunctionReturnType<
  typeof api.prescriptions.get
>;
export type PrescriptionListResponse = FunctionReturnType<
  typeof api.prescriptions.listDetailedForPatient
>;
export type PrescriptionListItem = PrescriptionListResponse[number];
export type PrescriptionMedicationResponse =
  PrescriptionResponse['medications'][number];
export type PrescriptionStatus = PrescriptionResponse['status'];

export type CreatePrescriptionRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.prescriptions.create>
>;
export type CreatePrescriptionResponse = FunctionReturnType<
  typeof api.prescriptions.create
>;
export type UpdatePrescriptionRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.prescriptions.update>>,
  'prescriptionId'
>;
export type UpdatePrescriptionResponse = FunctionReturnType<
  typeof api.prescriptions.update
>;
export type DeletePrescriptionResponse = FunctionReturnType<
  typeof api.prescriptions.remove
>;

export type MedicationInput = CreatePrescriptionRequest['medications'][number];

export type GetPrescriptionsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.prescriptions.listDetailedForPatient>
>;

export interface PrescriptionsQueryOptions {
  enabled?: boolean;
}
