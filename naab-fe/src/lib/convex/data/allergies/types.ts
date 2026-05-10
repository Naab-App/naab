import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type AllergyResponse = FunctionReturnType<typeof api.allergies.get>;
export type AllergyListResponse = FunctionReturnType<typeof api.allergies.list>;
export type AllergyListItem = AllergyListResponse['data'][number];

export type PatientAllergiesResponse = FunctionReturnType<
  typeof api.patientAllergies.listForPatient
>;
export type PatientAllergyResponse = PatientAllergiesResponse['data'][number];
export type PatientAllergyItem = PatientAllergyResponse;

export type CreateAllergyRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.allergies.create>
>;
export type CreateAllergyResponse = FunctionReturnType<
  typeof api.allergies.create
>;

export type UpdateAllergyRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.allergies.update>>,
  'allergyId'
>;
export type UpdateAllergyResponse = FunctionReturnType<
  typeof api.allergies.update
>;

export type DeleteAllergyResponse = FunctionReturnType<
  typeof api.allergies.remove
>;

export type AssignPatientAllergyRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAllergies.assign>
>;
export type AssignPatientAllergyResponse = FunctionReturnType<
  typeof api.patientAllergies.assign
>;

export type SetPatientAllergiesRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.patientAllergies.setForPatient>>,
  'patientId'
>;
export type SetPatientAllergiesResponse = FunctionReturnType<
  typeof api.patientAllergies.setForPatient
>;

export type UnassignPatientAllergyRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAllergies.unassign>
>;
export type UnassignPatientAllergyResponse = FunctionReturnType<
  typeof api.patientAllergies.unassign
>;

export type GetAllergiesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.allergies.list>
>;
export type AllergySortBy = NonNullable<GetAllergiesQueryParams['sortBy']>;
export type DangerLevel = NonNullable<GetAllergiesQueryParams['dangerLevel']>;

export interface AllergiesQueryOptions {
  enabled?: boolean;
}
