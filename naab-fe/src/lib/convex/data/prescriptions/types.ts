import type { QueryErrorDisplayMode } from '@/lib/convex/client';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type PrescriptionResponse = FunctionReturnType<
  typeof api.prescriptions.get
>;
export type PrescriptionMedicationResponse =
  PrescriptionResponse['medications'][number];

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

export type GetPrescriptionsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.prescriptions.listDetailedForPatient>
>;

export interface PrescriptionsQueryOptions {
  enabled?: boolean;
  errorDisplay?: QueryErrorDisplayMode;
}
