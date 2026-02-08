import type { UseQueryOptions } from '@tanstack/react-query';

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

export interface VisitResponse {
  id: string;
  patientId: string;
  dentistId: string;
  branchId: string;
  organizationId: string;
  title?: string | null;
  notes?: string | null;
  status: 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  scheduledAt?: string | null;
  completedAt?: string | null;
  totalPrice: number;
  dentistName?: string | null;
  toothTreatments: ToothTreatmentResponse[];
  invoiceId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VisitListResponse {
  data: VisitResponse[];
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

export interface CreateVisitRequest {
  patientId: string;
  dentistId: string;
  branchId: string;
  title?: string | null;
  notes?: string | null;
  scheduledAt?: string | null;
}

export interface UpdateVisitRequest {
  title?: string | null;
  notes?: string | null;
  status?: 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  scheduledAt?: string | null;
  dentistId?: string;
}

export interface AddToothTreatmentRequest {
  toothNumber: number;
  treatmentId: string;
  priceOverride?: number | null;
}

export interface UpdateToothTreatmentRequest {
  priceOverride?: number | null;
}

export interface GetVisitsQueryParams {
  patientId: string;
  status?: 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
}

export interface SyncVisitInvoicesRequest {
  patientId: string;
}

export interface SyncVisitInvoicesResponse {
  data: VisitResponse[];
}

export type VisitsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
