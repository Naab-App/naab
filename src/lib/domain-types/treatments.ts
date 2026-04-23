import type { ConvexListMeta } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';

/** Mirrors `toTreatmentDto` in `naab-be-convex/convex/treatments.ts`. */
export interface TreatmentDto {
  id: string;
  organizationId: string;
  name: string;
  code: string | null;
  description: string | null;
  color: string;
  price: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentSummaryDto {
  id: string;
  name: string;
  code: string | null;
  color: string;
  price: string;
  isActive: boolean;
  sortOrder: number;
}

export interface TreatmentListResponse {
  data: TreatmentDto[];
  meta: ConvexListMeta;
}

export interface TreatmentSummaryListResponse {
  data: TreatmentSummaryDto[];
}
export type TreatmentResponse = TreatmentDto;
export type CreateTreatmentResponse = TreatmentDto & { treatmentId?: string };
export type UpdateTreatmentResponse = TreatmentDto & { treatmentId?: string };

export type TreatmentSortBy =
  | 'name'
  | 'code'
  | 'isActive'
  | 'price'
  | 'color'
  | 'sortOrder'
  | 'createdAt'
  | 'updatedAt';

export interface GetTreatmentsQueryParams {
  page?: number;
  limit?: number;
  isActive?: boolean;
  search?: string;
  filter?: string;
  sortBy?: TreatmentSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface GetTreatmentsSummaryQueryParams {
  search?: string;
  isActive?: boolean | 'true' | 'false';
}

export interface CreateTreatmentRequest {
  name: string;
  code?: string | null;
  description?: string | null;
  price: number | string;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateTreatmentRequest {
  name?: string;
  code?: string | null;
  description?: string | null;
  price?: number | string;
  color?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export type TreatmentsQueryOptions<TData> = LegacyDataHookOptions<TData>;
