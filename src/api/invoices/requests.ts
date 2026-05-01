import { ensureData } from '../common/api-helpers';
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

  return ensureData(response.data, 'get invoices');
}

async function getInvoiceFn(invoiceId: string) {
  const response = await apiClient.GET('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } }
  });

  return ensureData(response.data, 'get invoice') as InvoiceResponse;
}

async function createInvoiceFn(body: CreateInvoiceRequest) {
  const response = await apiClient.POST('/api/v1/invoices', { body });

  return ensureData(response.data, 'create invoice') as CreateInvoiceResponse;
}

async function updateInvoiceFn(invoiceId: string, body: UpdateInvoiceRequest) {
  const response = await apiClient.PATCH('/api/v1/invoices/{invoiceId}', {
    params: { path: { invoiceId } },
    body
  });

  return ensureData(response.data, 'update invoice') as UpdateInvoiceResponse;
}

async function issueInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/issue', {
    params: { path: { invoiceId } }
  });

  return ensureData(response.data, 'issue invoice') as IssueInvoiceResponse;
}

async function cancelInvoiceFn(invoiceId: string) {
  const response = await apiClient.POST('/api/v1/invoices/{invoiceId}/cancel', {
    params: { path: { invoiceId } }
  });

  return ensureData(response.data, 'cancel invoice') as CancelInvoiceResponse;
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

  return ensureData(
    response.data,
    'add invoice payment'
  ) as AddInvoicePaymentResponse;
}

async function updateInvoicePaymentFn(
  invoiceId: string,
  paymentId: string,
  body: { amount: number | string }
) {
  const response = await apiClient.PATCH(
    '/api/v1/invoices/{invoiceId}/payments/{paymentId}',
    {
      params: { path: { invoiceId, paymentId } },
      body
    }
  );

  return ensureData(
    response.data,
    'update invoice payment'
  ) as AddInvoicePaymentResponse;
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
