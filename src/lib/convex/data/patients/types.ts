import type { api } from '@/lib/convex/convex-server-api';
import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';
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
export type RestorePatientResponse = FunctionReturnType<
  typeof api.patients.restore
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

export type GetToothHistoryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.visits.getToothHistoryByPatient>
> & {
  /** Client-side filter; not sent to Convex. */
  toothNumber?: number;
};
export type ToothHistoryResponse = FunctionReturnType<
  typeof api.visits.getToothHistoryByPatient
>;
export type ToothHistoryItem = ToothHistoryResponse['data'][number];

export type PatientPunctualityResponse = FunctionReturnType<
  typeof api.visits.getPatientPunctuality
>;
export type PatientPunctualitySummary = NonNullable<
  PatientPunctualityResponse['data']
>;

export interface PatientsQueryOptions {
  enabled?: boolean;
}
