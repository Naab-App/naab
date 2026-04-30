import type { UseQueryOptions } from '@tanstack/react-query';

export type VisitStatus =
  | 'draft'
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'late';

export type VisitWriteStatus = Exclude<VisitStatus, 'no_show' | 'late'>;

export interface ToothTreatmentResponse {
  id: string;
  visitId: string;
  toothNumber: number;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  treatmentCode?: string | null;
  catalogPrice: number;
  priceOverride?: number | null;
  effectivePrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitStockItemResponse {
  id: string;
  visitId: string;
  stockItemId: string;
  stockItemName: string;
  stockItemImageUrl?: string | null;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitResponse {
  id: string;
  patientId: string;
  dentistId: string;
  branchId: string;
  treatmentPlanId?: string | null;
  organizationId: string;
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides: Record<string, number>;
  status: VisitStatus;
  scheduledAt?: string | null;
  endTime?: string | null;
  checkedInAt?: string | null;
  completedAt?: string | null;
  patientArrivedAt?: string | null;
  lateByMinutes?: number | null;
  cancellationReason?: string | null;
  totalPrice: number;
  dentistName?: string | null;
  toothTreatments: ToothTreatmentResponse[];
  stockItems: VisitStockItemResponse[];
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  /** Payments allocated to this visit’s invoice; absent or null when there is no invoice. */
  invoicePaidAmount?: number | null;
  createdAt: string;
  updatedAt: string;
}

export type InvoiceStatus =
  | 'draft'
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface VisitListResponse {
  data: VisitResponse[];
  meta: PaginationMeta;
}

export interface ToothHistoryItem {
  id: string;
  toothNumber: number;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  treatmentCode?: string | null;
  effectivePrice: number;
  visitId: string;
  visitTitle?: string | null;
  visitStatus: string;
  visitDate?: string | null;
  dentistName?: string | null;
}

export interface ToothHistoryResponse {
  data: ToothHistoryItem[];
}

export interface PatientPunctualitySummary {
  totalVisits?: number;
  checkedInVisits?: number;
  onTimeVisits?: number;
  lateVisits?: number;
  noShowVisits?: number;
  averageLateMinutes?: number | null;
}

export interface PatientPunctualityResponse extends PatientPunctualitySummary {
  data?: PatientPunctualitySummary;
}

export interface CreateVisitRequest {
  patientId: string;
  dentistId: string;
  branchId: string;
  treatmentPlanId?: string | null;
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides?: Record<string, number>;
  scheduledAt?: string | null;
  endTime?: string | null;
}

export interface UpdateVisitRequest {
  title?: string | null;
  notes?: string | null;
  treatmentPriceOverrides?: Record<string, number>;
  status?: VisitWriteStatus;
  scheduledAt?: string | null;
  endTime?: string | null;
  dentistId?: string;
  branchId?: string;
  cancellationReason?: string | null;
  patientArrivedAt?: string | null;
}

export interface AddToothTreatmentRequest {
  toothNumber: number;
  treatmentId: string;
  priceOverride?: number | null;
}

export interface UpdateToothTreatmentRequest {
  priceOverride?: number | null;
}

export interface VisitListFilters {
  patientId?: string;
  dentistId?: string;
  status?: VisitStatus;
  date?: string;
  start?: string;
  end?: string;
  excludeFinished?: boolean;
  upcomingOnly?: boolean;
  unpaidOnly?: boolean;
  invoiceStatus?: InvoiceStatus;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'scheduledAt' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export type GetVisitsQueryParams = VisitListFilters;

export interface SyncVisitInvoicesRequest {
  patientId: string;
}

export interface SyncVisitInvoicesResponse {
  data: VisitResponse[];
}

export interface BatchSyncOperations {
  createVisits?: CreateVisitRequest[];
  updateVisits?: { visitId: string; body: UpdateVisitRequest }[];
  deleteVisitIds?: string[];
  addTreatments?: { visitId: string; body: AddToothTreatmentRequest }[];
  removeTreatmentIds?: string[];
  updateTreatments?: {
    toothTreatmentId: string;
    priceOverride: number | null;
  }[];
  addStockItems?: { visitId: string; stockItemId: string; quantity: number }[];
  removeStockItemIds?: string[];
  updateStockItems?: { id: string; quantity: number }[];
}

export interface BatchSyncRequest {
  patientId: string;
  operations: BatchSyncOperations;
  syncInvoices?: boolean;
  preAppliedPatientPriceDelta?: number;
}

export interface BatchSyncResponse {
  data: VisitResponse[];
  createdVisitIds: string[];
}

export type VisitsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
