import type { UseQueryOptions } from '@tanstack/react-query';
import type { PaginatedResponse } from '../common/api-helpers';

export interface FamilyMember {
  id: string;
  fullName: string;
  isHead: boolean;
}

export interface FamilyResponse {
  id: string;
  name: string;
  headPatientId: string | null;
  headPatientName: string | null;
  organizationId: string;
  memberCount: number;
  members?: FamilyMember[];
  createdAt: string;
  updatedAt: string;
}

export type FamilyListResponse = PaginatedResponse<FamilyResponse>;

export interface GetFamiliesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface CreateFamilyRequest {
  name: string;
  headPatientId?: string | null;
}

export interface UpdateFamilyRequest {
  name?: string;
  headPatientId?: string | null;
}

export interface ManageFamilyMembersRequest {
  memberPatientIds: string[];
  headPatientId?: string | null;
}

export type FamiliesQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
