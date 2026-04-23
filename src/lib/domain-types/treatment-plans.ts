import type { ConvexListMeta } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';
import type { VisitStatus } from './visits';

export interface VisitSummaryForTreatmentPlan {
  id: string;
  dentistId: string;
  branchId: string;
  title: string | null;
  status: VisitStatus;
  scheduledAt?: string;
  startTime?: string | null;
  endTime?: string | null;
  totalPrice: string;
  dentistName?: string | null;
  commissionRate?: number | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentPlanInvoiceSnapshot {
  id: string;
  invoiceNumber: string;
  totalAmount: string;
  paidAmount: string;
  balance: string;
  status: 'draft' | 'pending' | 'partial' | 'paid' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

/** Mirrors `buildTreatmentPlanReadModel` in `naab-be-convex/convex/model/readModels.ts`. */
export interface TreatmentPlanResponse {
  id: string;
  patientId: string;
  organizationId: string;
  title: string;
  invoice: TreatmentPlanInvoiceSnapshot | null;
  visits: VisitSummaryForTreatmentPlan[];
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentPlansListResponse {
  data: TreatmentPlanResponse[];
  meta: ConvexListMeta;
}

export type TreatmentPlanListItem = TreatmentPlanResponse;

export interface CreateTreatmentPlanRequest {
  patientId: string;
  title: string;
  notes?: string | null;
  dentistId?: string;
  baseVisitId?: string | null;
}

export type CreateTreatmentPlanResponse = TreatmentPlanResponse;
export interface UpdateTreatmentPlanRequest {
  title?: string | null;
  notes?: string | null;
  dentistId?: string;
}
export type UpdateTreatmentPlanResponse = TreatmentPlanResponse;

export type TreatmentPlanSortBy = 'createdAt' | 'title';

export interface GetTreatmentPlansQueryParams {
  patientId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: TreatmentPlanSortBy;
  sortOrder?: 'asc' | 'desc';
}

export type TreatmentPlansQueryOptions<TData> = LegacyDataHookOptions<TData>;
