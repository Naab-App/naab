import type { UseQueryOptions } from '@tanstack/react-query';
import type { ToothHistoryResponse } from '@/api/visits/types';

export type DentitionType = 'adult' | 'child';

export type PatientDashboardStatus =
  | 'active'
  | 'followUp'
  | 'completed'
  | 'inactive';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PatientFamilySummary {
  id: string;
  name: string | null;
}

export interface PatientAllergyResponse {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: 'danger' | 'normal';
}

export interface PatientResponse {
  id: string;
  customId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  dentitionType: DentitionType;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  photoUrl: string | null;
  notes: string | null;
  familyId: string | null;
  family: PatientFamilySummary | null;
  primaryDentistId: string | null;
  userId: string | null;
  organizationId: string;
  linkCode: string;
  linkToken: string;
  isActive: boolean;
  status: PatientDashboardStatus;
  balance: number;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  availableBalance: number;
  visitCount: number;
  lastVisitAt: string | null;
  allergies: PatientAllergyResponse[];
  hasDangerAllergy: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PatientListResponse {
  data: PatientResponse[];
  meta: PaginationMeta;
}

export interface PatientSummaryItem {
  id: string;
  customId: string | null;
  fullName: string;
  photoUrl: string | null;
}

export interface PatientSummaryListResponse {
  data: PatientSummaryItem[];
  meta: PaginationMeta;
}

export interface PatientDentistResponse {
  id: string;
  userId: string;
  specialization: string | null;
  color: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  } | null;
}

export type PatientDentistsResponse = PatientDentistResponse[];

export interface CreatePatientRequest {
  fullName: string;
  customId?: string;
  phone?: string;
  email?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  dentitionType?: DentitionType;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  photoUrl?: string;
  notes?: string;
  familyId?: string;
  primaryDentistId?: string;
}

export type CreatePatientResponse = PatientResponse;

export interface UpdatePatientRequest {
  fullName?: string;
  customId?: string | null;
  phone?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  dentitionType?: DentitionType;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  photoUrl?: string | null;
  notes?: string | null;
  familyId?: string | null;
  primaryDentistId?: string | null;
  isActive?: boolean;
}

export type UpdatePatientResponse = PatientResponse;
export type RestorePatientResponse = PatientResponse;

export type PatientSortBy =
  | 'createdAt'
  | 'fullName'
  | 'familyName'
  | 'gender'
  | 'phone'
  | 'totalInvoiced'
  | 'totalPaid'
  | 'totalUnpaid'
  | 'availableBalance'
  | 'status'
  | 'lastVisitAt';

export interface GetPatientsQueryParams {
  page?: number;
  limit?: number;
  isActive?: boolean;
  status?: PatientDashboardStatus;
  gender?: 'male' | 'female' | 'other';
  familyId?: string;
  mustInclude?: string;
  visitedByDentistId?: string;
  search?: string;
  filter?: string;
  sortBy?: PatientSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface GetPatientsSummaryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export interface GetToothHistoryQueryParams {
  toothNumber?: number;
}

export type { ToothHistoryResponse };

export interface RegenerateLinkResponse {
  linkCode: string;
  linkToken: string;
}
