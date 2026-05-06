import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type InvoiceResponse = FunctionReturnType<
  typeof api.invoices.getDetailed
>;
export type InvoiceListResponse = FunctionReturnType<
  typeof api.invoices.listDetailedPage
>;
export type InvoiceListItem = InvoiceListResponse['data'][number];
export type InvoiceStatus = InvoiceListItem['status'];
export type InvoicePayment = InvoiceResponse['payments'][number];
export type InvoicePatient = NonNullable<InvoiceResponse['patient']>;
export type InvoicePersonSummary = NonNullable<InvoiceListItem['patient']>;

export type InvoiceSortBy = NonNullable<
  FunctionArgs<typeof api.invoices.listDetailedPage>['sortBy']
>;

export type GetInvoicesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.invoices.listDetailedPage>
>;

export type GetInvoiceQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.invoices.getDetailed>
>;

export type CreateInvoiceRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.invoices.create>
>;
export type CreateInvoiceResponse = FunctionReturnType<
  typeof api.invoices.create
>;

export interface UpdateInvoiceRequest {
  status?: InvoiceStatus;
  cancellationReason?: string;
}

export type UpdateInvoiceResponse = InvoiceResponse;
export interface UpdateInvoiceBillingPatientRequest {
  billingPatientId: string | null;
}
export type UpdateInvoiceBillingPatientResponse = FunctionReturnType<
  typeof api.invoices.updateBillingPatient
>;
export type DeleteInvoiceResponse = FunctionReturnType<
  typeof api.invoices.remove
>;
export type DeleteInvoiceRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.invoices.remove>
>;

type CreatePaymentRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.payments.create>
>;

export interface AddInvoicePaymentRequest extends Omit<
  CreatePaymentRequest,
  'amount' | 'clinicId' | 'invoiceId' | 'method' | 'paidAt' | 'paidByPatientId'
> {
  amount: number | string;
  paymentMethod?: CreatePaymentRequest['method'] | 'credit_card' | null;
  paidByPatientId?: string;
  receivedAt?: string;
}

export type AddInvoicePaymentResponse = FunctionReturnType<
  typeof api.payments.create
>;

type CreateSplitPaymentRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.payments.createSplit>
>;

export interface AddInvoiceSplitPaymentRequest
  extends Omit<
    CreateSplitPaymentRequest,
    'clinicId' | 'invoiceId' | 'paidByPatientId' | 'entries'
  > {
  paidByPatientId?: string;
  entries: Array<{
    amount: number | string;
    paymentMethod: CreatePaymentRequest['method'] | 'credit_card';
    notes?: string;
    receivedAt?: string;
  }>;
}

export type AddInvoiceSplitPaymentResponse = FunctionReturnType<
  typeof api.payments.createSplit
>;

export interface UpdateInvoicePaymentRequest {
  amount: number | string;
}

export type UpdateInvoicePaymentResponse = FunctionReturnType<
  typeof api.payments.update
>;
export type DeleteInvoicePaymentResponse = FunctionReturnType<
  typeof api.payments.remove
>;

export interface InvoicesQueryOptions {
  enabled?: boolean;
}
