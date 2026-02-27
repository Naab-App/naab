import { appEnv } from '@/config/env';
import { apiClient } from '../openapi-instance';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CancelInvoiceResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  GetInvoicesQueryParams,
  InvoiceResponse,
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from './types';

async function getInvoicesFn(params?: GetInvoicesQueryParams) {
  const response = await apiClient.GET('/api/v1/invoices', {
    params: { query: params as Record<string, unknown> }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get invoices');
  }

  return response.data;
}

async function getInvoiceFn(invoiceId: string) {
  const response = await apiClient.GET('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get invoice');
  }

  return response.data as InvoiceResponse;
}

async function createInvoiceFn(body: CreateInvoiceRequest) {
  const response = await apiClient.POST('/api/v1/invoices', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create invoice');
  }

  return response.data as CreateInvoiceResponse;
}

async function updateInvoiceFn(invoiceId: string, body: UpdateInvoiceRequest) {
  const response = await apiClient.PATCH('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update invoice');
  }

  return response.data as UpdateInvoiceResponse;
}

async function issueInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/issue', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from issue invoice');
  }

  return response.data as IssueInvoiceResponse;
}

async function cancelInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/cancel', {
    params: { path: { invoiceId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from cancel invoice');
  }

  return response.data as CancelInvoiceResponse;
}

async function addInvoicePaymentFn(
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

async function updateInvoicePaymentFn(
  invoiceId: string,
  paymentId: string,
  body: { amount: number | string }
) {
  // OpenAPI spec lacks PATCH for this path; backend supports it. Use fetch until spec is regenerated.
  const res = await fetch(
    `${appEnv.VITE_API_BASE_URL}/api/v1/invoices/${invoiceId}/payments/${paymentId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    }
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const err = new Error(
      errData?.error?.message ?? 'Failed to update payment'
    );
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }

  const data = (await res.json()) as AddInvoicePaymentResponse;

  return data;
}

async function deleteInvoicePaymentFn(invoiceId: string, paymentId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/invoices/{invoiceId}/payments/{paymentId}',
    {
      params: { path: { invoiceId, paymentId } }
    }
  );

  return response;
}

async function deleteInvoiceFn(invoiceId: string) {
  const response = await apiClient.DELETE('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } }
  });

  return response;
}

export const functions = {
  getInvoices: getInvoicesFn,
  getInvoice: getInvoiceFn,
  createInvoice: createInvoiceFn,
  updateInvoice: updateInvoiceFn,
  issueInvoice: issueInvoiceFn,
  cancelInvoice: cancelInvoiceFn,
  addInvoicePayment: addInvoicePaymentFn,
  updateInvoicePayment: updateInvoicePaymentFn,
  deleteInvoicePayment: deleteInvoicePaymentFn,
  deleteInvoice: deleteInvoiceFn
};

export {
  getInvoicesFn,
  getInvoiceFn,
  createInvoiceFn,
  updateInvoiceFn,
  issueInvoiceFn,
  cancelInvoiceFn,
  addInvoicePaymentFn,
  updateInvoicePaymentFn,
  deleteInvoicePaymentFn,
  deleteInvoiceFn
};
