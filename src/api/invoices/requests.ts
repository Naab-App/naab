import { apiClient } from '@/api/openapi-instance';

import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CancelInvoiceResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  GetInvoicesQueryParams,
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from './types';

export async function getInvoicesFn(params?: GetInvoicesQueryParams) {
  const response = await apiClient.GET('/api/v1/invoices', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get invoices');
  }

  return response.data;
}

export async function getInvoiceFn(invoiceId: string) {
  const response = await apiClient.GET('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get invoice');
  }

  return response.data;
}

export async function createInvoiceFn(body: CreateInvoiceRequest) {
  const response = await apiClient.POST('/api/v1/invoices', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create invoice');
  }

  return response.data as CreateInvoiceResponse;
}

export async function updateInvoiceFn(
  invoiceId: string,
  body: UpdateInvoiceRequest
) {
  const response = await apiClient.PATCH('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update invoice');
  }

  return response.data as UpdateInvoiceResponse;
}

export async function issueInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/issue', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from issue invoice');
  }

  return response.data as IssueInvoiceResponse;
}

export async function cancelInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/cancel', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from cancel invoice');
  }

  return response.data as CancelInvoiceResponse;
}

export async function addInvoicePaymentFn(
  invoiceId: string,
  body: AddInvoicePaymentRequest
) {
  const response = await apiClient.POST(
    '/api/v1/invoices/{invoiceId}/payments',
    {
      params: { path: { invoiceId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from add invoice payment');
  }

  return response.data as AddInvoicePaymentResponse;
}

export async function deleteInvoicePaymentFn(
  invoiceId: string,
  paymentId: string
) {
  const response = await apiClient.DELETE(
    '/api/v1/invoices/{invoiceId}/payments/{paymentId}',
    {
      params: { path: { invoiceId, paymentId } }
    }
  );

  return response;
}

export async function deleteInvoiceFn(invoiceId: string) {
  const response = await apiClient.DELETE('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } }
  });

  return response;
}
