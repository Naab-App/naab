import type { ConvexListMeta } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';

/** Mirrors `buildDentistDto` in `naab-be-convex/convex/dentists.ts`. */
export interface DentistDto {
  id: string;
  memberId: string;
  userId: string;
  licenseNumber: string | null;
  specialization: string | null;
  phone: string | null;
  bio: string | null;
  commissionRate: number;
  color: string;
  organizationId: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DentistSummaryDto {
  id: string;
  memberId: string;
  userId: string;
  specialization: string | null;
  color: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  };
}

export interface DentistListResponse {
  data: DentistDto[];
  meta: ConvexListMeta;
}

export interface DentistSummaryListResponse {
  data: DentistSummaryDto[];
  meta: ConvexListMeta;
}

export type DentistResponse = DentistDto;
export type DentistScheduleResponse = Record<string, unknown>;

export interface CreateDentistRequest {
  memberId: string;
  licenseNumber?: string | null;
  specialization?: string | null;
  phone?: string | null;
  bio?: string | null;
}

export type CreateDentistResponse = DentistDto;
export interface UpdateDentistRequest {
  licenseNumber?: string | null;
  specialization?: string | null;
  phone?: string | null;
  bio?: string | null;
  commissionRate?: number;
  color?: string;
}

export type UpdateDentistResponse = DentistDto;
export type RestoreDentistResponse = DentistResponse;

export interface GetDentistsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  specialization?: string;
  hasCommission?: string;
  sortBy?: 'name' | 'phone' | 'commissionRate' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  mustInclude?: string;
}

export interface GetDentistsSummaryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  mustInclude?: string;
}

export interface GetDentistScheduleQueryParams {
  startDate?: string | null;
  endDate?: string | null;
}

export type DentistsQueryOptions<TData> = LegacyDataHookOptions<TData>;

/** Rows from `dentists.eligibleMembers` in Convex. */
export interface EligibleMemberRow {
  memberId: string;
  userId: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
}

export type EligibleMembersResponse = EligibleMemberRow[];

export interface PromoteMemberRequest {
  memberId: string;
}
export type PromoteMemberResponse = DentistDto;
