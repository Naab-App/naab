import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type PatientResponse = FunctionReturnType<typeof api.patients.get>;

export type PatientListResponse = FunctionReturnType<typeof api.patients.list>;
export type PatientSummaryListResponse = FunctionReturnType<
  typeof api.patients.getSummary
>;
export type PatientSummaryItem = PatientSummaryListResponse['data'][number];
export type PatientSummary = PatientSummaryItem;

export type PatientFamilySummary = NonNullable<PatientResponse['family']>;
export type PatientAllergyResponse = PatientResponse['allergies'][number];

export type PatientDentistsResponse = FunctionReturnType<
  typeof api.patients.getDentists
>;
export type PatientDentistResponse = PatientDentistsResponse[number];

export type CreatePatientRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.patients.create>
>;
export type CreatePatientResponse = FunctionReturnType<
  typeof api.patients.create
>;
export type UpdatePatientRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.patients.update>>,
  'patientId'
>;
export type UpdatePatientResponse = FunctionReturnType<
  typeof api.patients.update
>;
export type DeletePatientResponse = FunctionReturnType<
  typeof api.patients.remove
>;
export type RestorePatientResponse = FunctionReturnType<
  typeof api.patients.restore
>;
export type RefundPatientBalanceRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.patients.refundBalance>>,
  'patientId'
>;
export type RefundPatientBalanceResponse = FunctionReturnType<
  typeof api.patients.refundBalance
>;
export type RegenerateLinkResponse = FunctionReturnType<
  typeof api.patients.regenerateLink
>;

export type GetPatientsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.patients.list>
>;
export type GetPatientsSummaryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.patients.getSummary>
>;
export type PatientSortBy = NonNullable<GetPatientsQueryParams['sortBy']>;

export interface PatientsQueryOptions {
  enabled?: boolean;
}
