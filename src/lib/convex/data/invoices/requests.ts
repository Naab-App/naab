import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toInvoiceListRequestArgs,
  toInvoiceRequestArgs
} from '@/lib/convex/data/invoices/queries';
import type {
  AddInvoicePaymentRequest,
  CreateInvoiceRequest,
  GetInvoicesQueryParams,
  InvoiceListResponse,
  InvoicePayment,
  InvoiceResponse,
  UpdateInvoicePaymentRequest,
  UpdateInvoiceRequest
} from '@/lib/convex/data/invoices/types';
import { toConvexQueryArgs } from '@/lib/convex/query-options';
import type { FunctionArgs } from 'convex/server';

function parseAmount(value: number | string) {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));

  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid invoice amount');
  }

  return parsed;
}

function mapPaymentMethod(
  method: AddInvoicePaymentRequest['paymentMethod']
): 'bank_transfer' | 'card' | 'cash' | 'credit' {
  switch (method) {
    case 'bank_transfer':
      return 'bank_transfer';
    case 'credit':
      return 'credit';
    case 'credit_card':
      return 'card';
    case 'cash':
    case null:
    case undefined:
    default:
      return 'cash';
  }
}

function toCreateInvoiceArgs(body: CreateInvoiceRequest) {
  return toConvexQueryArgs<
    FunctionArgs<typeof convexApi.invoices.create>,
    CreateInvoiceRequest
  >(body, {
    clinicId: 'clinics',
    treatmentPlanId: 'treatmentPlans',
    visitId: 'visits'
  });
}

function toInvoiceMutationArgs<
  Mutation extends
    | typeof convexApi.invoices.issue
    | typeof convexApi.invoices.remove
>(invoiceId: string): FunctionArgs<Mutation> {
  return toConvexQueryArgs<FunctionArgs<Mutation>, { invoiceId: string }>(
    { invoiceId },
    {
      invoiceId: 'invoices'
    }
  );
}

function toCancelInvoiceArgs(invoiceId: string, cancellationReason?: string) {
  return toConvexQueryArgs<
    FunctionArgs<typeof convexApi.invoices.cancel>,
    { invoiceId: string; cancellationReason?: string }
  >(
    { invoiceId, cancellationReason },
    {
      invoiceId: 'invoices'
    }
  );
}

async function getInvoicesFn(
  params?: GetInvoicesQueryParams
): Promise<InvoiceListResponse> {
  return await requireConvexClient().query(
    convexApi.invoices.listDetailedPage,
    toInvoiceListRequestArgs(params)
  );
}

async function getInvoiceFn(invoiceId: string): Promise<InvoiceResponse> {
  return await requireConvexClient().query(
    convexApi.invoices.getDetailed,
    toInvoiceRequestArgs(invoiceId)
  );
}

async function createInvoiceFn(
  body: CreateInvoiceRequest
): Promise<InvoiceResponse> {
  const response = await requireConvexClient().mutation(
    convexApi.invoices.create,
    toCreateInvoiceArgs(body)
  );

  return await getInvoiceFn(response.invoiceId);
}

async function updateInvoiceFn(
  invoiceId: string,
  body: UpdateInvoiceRequest
): Promise<InvoiceResponse> {
  if (body.status === 'cancelled') {
    return await cancelInvoiceFn(invoiceId, body.cancellationReason);
  }

  if (body.status && body.status !== 'draft') {
    return await issueInvoiceFn(invoiceId);
  }

  return await getInvoiceFn(invoiceId);
}

async function issueInvoiceFn(invoiceId: string): Promise<InvoiceResponse> {
  await requireConvexClient().mutation(
    convexApi.invoices.issue,
    toInvoiceMutationArgs<typeof convexApi.invoices.issue>(invoiceId)
  );

  return await getInvoiceFn(invoiceId);
}

async function cancelInvoiceFn(
  invoiceId: string,
  cancellationReason?: string
): Promise<InvoiceResponse> {
  await requireConvexClient().mutation(
    convexApi.invoices.cancel,
    toCancelInvoiceArgs(invoiceId, cancellationReason)
  );

  return await getInvoiceFn(invoiceId);
}

async function addInvoicePaymentFn(
  invoiceId: string,
  body: AddInvoicePaymentRequest
): Promise<InvoicePayment> {
  const invoice = await getInvoiceFn(invoiceId);
  const response = await requireConvexClient().mutation(
    convexApi.payments.create,
    toConvexQueryArgs<
      FunctionArgs<typeof convexApi.payments.create>,
      {
        invoiceId: string;
        paidByPatientId: string;
        amount: number;
        method: 'bank_transfer' | 'card' | 'cash' | 'credit';
        notes?: string;
        paidAt?: number;
      }
    >(
      {
        invoiceId,
        paidByPatientId: body.paidByPatientId ?? invoice.patientId,
        amount: parseAmount(body.amount),
        method: mapPaymentMethod(body.paymentMethod),
        notes: body.notes,
        paidAt: body.receivedAt
          ? new Date(body.receivedAt).getTime()
          : undefined
      },
      {
        invoiceId: 'invoices',
        paidByPatientId: 'patients'
      }
    )
  );
  const freshInvoice = await getInvoiceFn(invoiceId);
  const payment = freshInvoice.payments.find(
    (currentPayment) => currentPayment.id === response.paymentId
  );

  if (!payment) {
    throw new Error('No payment returned from add invoice payment');
  }

  return payment;
}

async function updateInvoicePaymentFn(
  invoiceId: string,
  paymentId: string,
  body: UpdateInvoicePaymentRequest
): Promise<InvoicePayment> {
  await requireConvexClient().mutation(
    convexApi.payments.update,
    toConvexQueryArgs<
      FunctionArgs<typeof convexApi.payments.update>,
      { paymentId: string; amount: number }
    >(
      {
        paymentId,
        amount: parseAmount(body.amount)
      },
      {
        paymentId: 'payments'
      }
    )
  );
  const freshInvoice = await getInvoiceFn(invoiceId);
  const payment = freshInvoice.payments.find(
    (currentPayment) => currentPayment.id === paymentId
  );

  if (!payment) {
    throw new Error('No payment returned from update invoice payment');
  }

  return payment;
}

async function deleteInvoicePaymentFn(_invoiceId: string, paymentId: string) {
  return await requireConvexClient().mutation(
    convexApi.payments.remove,
    toConvexQueryArgs<
      FunctionArgs<typeof convexApi.payments.remove>,
      { paymentId: string }
    >(
      { paymentId },
      {
        paymentId: 'payments'
      }
    )
  );
}

async function deleteInvoiceFn(invoiceId: string) {
  return await requireConvexClient().mutation(
    convexApi.invoices.remove,
    toInvoiceMutationArgs<typeof convexApi.invoices.remove>(invoiceId)
  );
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
  deleteInvoice: deleteInvoiceFn,
  fetchInvoiceDetails: getInvoiceFn
};

export {
  getInvoicesFn,
  getInvoiceFn,
  getInvoiceFn as fetchInvoiceDetails,
  createInvoiceFn,
  updateInvoiceFn,
  issueInvoiceFn,
  cancelInvoiceFn,
  addInvoicePaymentFn,
  updateInvoicePaymentFn,
  deleteInvoicePaymentFn,
  deleteInvoiceFn
};
