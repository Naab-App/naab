import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { DentitionMode, TreatmentScope } from '@naab/shared/clinical';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

type ConvexCreateVisitRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.visits.create>
>;
type ConvexUpdateVisitRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.visits.update>
>;
type ConvexVisitListFilters = UnbrandConvexIds<
  FunctionArgs<typeof api.visits.listDetailed>
>;

type GeneratedVisitResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.getDetailed>
>;
type GeneratedVisitListResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.listDetailed>
>;
type GeneratedVisitToothTreatment =
  GeneratedVisitResponse['toothTreatments'][number];

export type { DentitionMode, TreatmentScope } from '@naab/shared/clinical';

export type VisitToothTreatmentResponse = Omit<
  GeneratedVisitToothTreatment,
  'scope' | 'toothNumbers'
> & {
  scope?: TreatmentScope;
  toothNumbers?: number[];
};

export type VisitStockItemResponse = Omit<
  GeneratedVisitResponse['stockItems'][number],
  'stockItemImageUrl'
> & {
  stockItemImageUrl?: string | null;
};
export type VisitResponse = Omit<
  GeneratedVisitResponse,
  'stockItems' | 'lateByMinutes' | 'toothTreatments'
> & {
  dentition: DentitionMode;
  toothTreatments: VisitToothTreatmentResponse[];
  stockItems: VisitStockItemResponse[];
  lateByMinutes: number | null;
  isOptimistic?: boolean;
};
export type VisitListResponse = Omit<GeneratedVisitListResponse, 'data'> & {
  data: VisitResponse[];
};
export type VisitListItem = VisitListResponse['data'][number];

export type VisitStatus =
  | VisitResponse['status']
  | 'confirmed'
  | 'in_progress'
  | 'late';
type VisitWriteStatus = Exclude<
  VisitStatus,
  'confirmed' | 'in_progress' | 'late'
>;
export type VisitInvoiceStatus = NonNullable<
  ConvexVisitListFilters['invoiceStatus']
>;

export type CreateVisitRequest = Omit<
  ConvexCreateVisitRequest,
  | 'branchId'
  | 'dentistId'
  | 'patientId'
  | 'scheduledAt'
  | 'endTime'
  | 'status'
  | 'treatmentPlanId'
> & {
  patientId: string;
  dentistId: string;
  branchId: string;
  treatmentPlanId?: string | null;
  treatmentPriceOverrides?: Record<string, number>;
  scheduledAt?: string | null;
  endTime?: string | null;
  status?: ConvexCreateVisitRequest['status'];
  dentition?: DentitionMode;
  optimisticContext?: {
    patientName?: string;
    dentistName?: string;
    organizationId?: string;
  };
};
export type CreateVisitResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.create>
>;

export type UpdateVisitRequest = Omit<
  ConvexUpdateVisitRequest,
  'visitId' | 'scheduledAt' | 'endTime' | 'patientArrivedAt' | 'status'
> & {
  treatmentPriceOverrides?: Record<string, number>;
  status?: VisitWriteStatus;
  scheduledAt?: string | null;
  endTime?: string | null;
  patientArrivedAt?: string | null;
};
export type UpdateVisitResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.update>
>;
export type DeleteVisitResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.remove>
>;

export type AddToothTreatmentRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.visits.addToothTreatment>>,
  'visitId' | 'priceOverride'
> & {
  priceOverride?: number | null;
  scope?: TreatmentScope;
  toothNumbers?: number[];
};
export type AddToothTreatmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.addToothTreatment>
>;

export type UpdateToothTreatmentRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.visits.updateToothTreatment>>,
  'visitToothTreatmentId'
>;
export type UpdateToothTreatmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.updateToothTreatment>
>;
export type RemoveToothTreatmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.removeToothTreatment>
>;

export type GetVisitsQueryParams = Omit<ConvexVisitListFilters, 'status'> & {
  status?: VisitStatus;
};
export type VisitListFilters = GetVisitsQueryParams;

export type ToothHistoryResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.getToothHistoryByPatient>
>;

export type PatientPunctualityResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.getPatientPunctuality>
>;

export interface SyncVisitInvoicesRequest {
  patientId: string;
}
export interface SyncVisitInvoicesResponse {
  data: VisitListResponse['data'];
}

export type BatchSyncCreateVisitRequest = CreateVisitRequest & {
  clientTempId?: string;
};

export interface BatchSyncOperations {
  createVisits?: BatchSyncCreateVisitRequest[];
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

export type BatchSyncRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.visits.batchSync>>,
  'operations'
> & {
  operations: BatchSyncOperations;
  preAppliedPatientPriceDelta?: number;
  optimisticVisits?: VisitResponse[];
};
export type BatchSyncResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.visits.batchSync>
>;

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface BatchSyncDentistContext {
  myDentistId: string | null;
  visitDentistId: string;
  commissionRate: number;
}

export interface VisitsQueryOptions {
  enabled?: boolean;
  staleWhileRevalidate?: boolean;
}
