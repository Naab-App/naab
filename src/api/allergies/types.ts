import type { UseQueryOptions } from '@tanstack/react-query';

export type DangerLevel = 'danger' | 'normal';

export type AllergySortBy =
  | 'name'
  | 'dangerLevel'
  | 'description'
  | 'createdAt';

export interface GetAllergiesQueryParams {
  dangerLevel?: DangerLevel;
  search?: string;
  filter?: string;
  sortBy?: AllergySortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface AllergyResponse {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AllergyListResponse {
  data: AllergyResponse[];
}

export interface PatientAllergyItem {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

export interface PatientAllergiesResponse {
  data: PatientAllergyItem[];
}

export interface CreateAllergyRequest {
  name: string;
  description?: string | null;
  dangerLevel: DangerLevel;
}

export interface UpdateAllergyRequest {
  name?: string;
  description?: string | null;
  dangerLevel?: DangerLevel;
}

export interface AssignPatientAllergiesRequest {
  allergyIds: string[];
}

export type AllergiesQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
