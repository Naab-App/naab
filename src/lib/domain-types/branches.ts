import type { ConvexListMeta } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';

/** Mirrors `toBranchDto` in `naab-be-convex/convex/branches.ts`. */
export interface BranchDto {
  id: string;
  clinicId: string;
  name: string;
  code: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  isMain: boolean;
  isActive: boolean;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BranchListResponse {
  data: BranchDto[];
  meta: ConvexListMeta;
}

export type BranchResponse = BranchDto;

export interface CreateBranchRequest {
  name: string;
  code: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  isMain?: boolean;
  isActive?: boolean;
}

export type CreateBranchResponse = BranchDto;

export interface UpdateBranchRequest {
  name?: string;
  code?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  isMain?: boolean;
  isActive?: boolean;
}

export type UpdateBranchResponse = BranchDto;

export type BranchSortBy =
  | 'name'
  | 'phone'
  | 'address'
  | 'isActive'
  | 'createdAt';

export interface GetBranchesQueryParams {
  page?: number;
  limit?: number;
  includeInactive?: boolean;
  isActive?: boolean;
  isMain?: boolean;
  search?: string;
  filter?: string;
  sortBy?: BranchSortBy;
  sortOrder?: 'asc' | 'desc';
}

export type BranchesQueryOptions<TData> = LegacyDataHookOptions<TData>;
