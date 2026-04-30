import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type InvoiceListResponse =
  paths['/api/v1/invoices']['get']['responses']['200']['content']['application/json'];

export interface InvoicePersonSummary {
  id: string;
  fullName: string;
  address?: string | null;
}

export type InvoiceListItem = InvoiceListResponse['data'][number] & {
  visitId?: string | null;
  treatmentPlanId?: string | null;
  billingPatient?: InvoicePersonSummary;
};

export type InvoiceResponse =
  paths['/api/v1/invoices/{invoiceId}']['get']['responses']['200']['content']['application/json'] & {
    billingPatient?: InvoicePersonSummary;
  };

export type InvoiceStatus = InvoiceResponse['status'];

export type InvoicePayment = NonNullable<InvoiceResponse['payments']>[number];

export type InvoicePatient = NonNullable<InvoiceResponse['patient']>;

export interface InvoiceProcedure {
  id: string;
  name: string;
  cost: number;
  dentistId?: string | null;
}

export type CreateInvoiceRequest = NonNullable<
  paths['/api/v1/invoices']['post']['requestBody']
>['content']['application/json'];
export type CreateInvoiceResponse =
  paths['/api/v1/invoices']['post']['responses']['201']['content']['application/json'];

export type UpdateInvoiceRequest = NonNullable<
  paths['/api/v1/invoices/{invoiceId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateInvoiceResponse =
  paths['/api/v1/invoices/{invoiceId}']['patch']['responses']['200']['content']['application/json'];

export type IssueInvoiceResponse =
  paths['/api/v1/invoices/{invoiceId}/issue']['post']['responses']['200']['content']['application/json'];

export type CancelInvoiceResponse =
  paths['/api/v1/invoices/{invoiceId}/cancel']['post']['responses']['200']['content']['application/json'] & {
    refundedAmount: number;
  };

export type AddInvoicePaymentRequest = NonNullable<
  paths['/api/v1/invoices/{invoiceId}/payments']['post']['requestBody']
>['content']['application/json'];
export type AddInvoicePaymentResponse =
  paths['/api/v1/invoices/{invoiceId}/payments']['post']['responses']['201']['content']['application/json'];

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
  NonNullable<paths['/api/v1/invoices']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder' | 'search'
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
