import type {
  ConvexInvoiceListResponse,
  ConvexInvoicePayment,
  ConvexInvoiceReadModel,
  ConvexInvoiceTreatmentPlanSummary,
  ConvexInvoiceVisitDetails,
  ConvexInvoiceVisitSummary,
  ConvexInvoiceStatus
} from '@/lib/convex/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export interface InvoicePersonSummary {
  id: string;
  fullName: string;
  address?: string | null;
}

type InvoiceCore = Omit<
  ConvexInvoiceReadModel,
  | 'billingPatient'
  | 'patient'
  | 'payments'
  | 'totalDurationMinutes'
  | 'treatmentPlan'
  | 'treatments'
  | 'visit'
  | 'visitDetails'
  | 'visits'
>;

export interface InvoiceListItem extends InvoiceCore {
  dueDate?: null | string;
  refundedAmount?: number | string;
  billingPatient?: InvoicePersonSummary | null;
  patient?: InvoicePersonSummary | null;
  payments?: InvoicePayment[];
  totalDurationMinutes?: number;
  treatmentPlan?: ConvexInvoiceTreatmentPlanSummary | null;
  treatments?: ConvexInvoiceReadModel['treatments'];
  visit?: ConvexInvoiceVisitSummary | null;
  visitDetails?: ConvexInvoiceVisitDetails | null;
  visits?: ConvexInvoiceVisitSummary[];
}

export interface InvoiceResponse extends InvoiceCore {
  dueDate?: null | string;
  refundedAmount?: number | string;
  billingPatient?: InvoicePersonSummary | null;
  patient?: InvoicePersonSummary | null;
  payments?: InvoicePayment[];
  totalDurationMinutes?: number;
  treatmentPlan?: ConvexInvoiceTreatmentPlanSummary | null;
  treatments?: ConvexInvoiceReadModel['treatments'];
  visit?: ConvexInvoiceVisitSummary | null;
  visitDetails?: ConvexInvoiceVisitDetails | null;
  visits?: ConvexInvoiceVisitSummary[];
}

export interface InvoiceListResponse {
  data: InvoiceListItem[];
  meta: ConvexInvoiceListResponse['meta'];
}

export type InvoiceStatus = ConvexInvoiceStatus;

export type InvoicePayment = ConvexInvoicePayment;

export type InvoicePatient = NonNullable<InvoiceResponse['patient']>;

export interface InvoiceProcedure {
  id: string;
  name: string;
  cost: number;
  dentistId?: string | null;
}

export interface CreateInvoiceRequest {
  visitId?: string;
  treatmentPlanId?: string;
  [key: string]: unknown;
}

export type CreateInvoiceResponse = InvoiceResponse;

export interface UpdateInvoiceRequest {
  status?: InvoiceStatus;
  cancellationReason?: string;
  [key: string]: unknown;
}

export type UpdateInvoiceResponse = InvoiceResponse;

export type IssueInvoiceResponse = InvoiceResponse;

export type CancelInvoiceResponse = InvoiceResponse & {
  refundedAmount: number;
};

export interface AddInvoicePaymentRequest {
  amount: number | string;
  paymentMethod?: 'bank_transfer' | 'cash' | 'credit' | 'credit_card' | null;
  notes?: string;
  paidByPatientId?: string;
  receivedAt?: string;
  [key: string]: unknown;
}

export type AddInvoicePaymentResponse = InvoicePayment;

export interface UpdateInvoicePaymentRequest {
  amount: number | string;
}

export type UpdateInvoicePaymentResponse = AddInvoicePaymentResponse;

export type InvoiceSortBy =
  | 'createdAt'
  | 'invoiceNumber'
  | 'totalAmount'
  | 'balance'
  | 'status'
  | 'patientName'
  | 'address'
  | 'dentistName';

export type GetInvoicesQueryParams = Omit<
  {
    filter?: string;
    include?: string;
    limit?: number;
    page?: number;
    patientId?: string;
    search?: string;
    sortBy?: InvoiceSortBy;
    sortOrder?: 'asc' | 'desc';
    status?: InvoiceStatus;
  },
  never
> & {
  sortBy?: InvoiceSortBy;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  filter?: string;
};

export type InvoicesQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
