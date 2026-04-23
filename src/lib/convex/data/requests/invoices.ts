import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { functions as clinicSetupFunctions } from '@/lib/convex/data/requests/clinic-setup';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CancelInvoiceResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  GetInvoicesQueryParams,
  InvoiceListResponse,
  InvoiceResponse,
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from '@/lib/convex/api';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getActiveClinicId() {
  const activeClinic = await clinicSetupFunctions.getActiveClinic();

  if (!activeClinic) {
    throw new Error('No active clinic selected');
  }

  return activeClinic.id;
}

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

async function getInvoicesFn(
  params?: GetInvoicesQueryParams
): Promise<InvoiceListResponse> {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().query(
    convexApi.invoices.listDetailedPage,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.listDetailedPage>>({
      clinicId,
      filter: params?.filter,
      limit: params?.limit,
      page: params?.page,
      patientId: params?.patientId,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      status: params?.status
    })
  )) as InvoiceListResponse;
}

async function getInvoiceFn(invoiceId: string): Promise<InvoiceResponse> {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().query(
    convexApi.invoices.getDetailed,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.getDetailed>>({
      clinicId,
      invoiceId
    })
  )) as InvoiceResponse;
}

async function createInvoiceFn(
  body: CreateInvoiceRequest
): Promise<CreateInvoiceResponse> {
  const clinicId = await getActiveClinicId();
  const response = await requireConvexClient().mutation(
    convexApi.invoices.create,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.create>>({
      clinicId,
      treatmentPlanId:
        typeof body.treatmentPlanId === 'string'
          ? body.treatmentPlanId
          : undefined,
      visitId: typeof body.visitId === 'string' ? body.visitId : undefined
    })
  );

  return (await getInvoiceFn(response.invoiceId)) as CreateInvoiceResponse;
}

async function updateInvoiceFn(
  invoiceId: string,
  body: UpdateInvoiceRequest
): Promise<UpdateInvoiceResponse> {
  if (body.status === 'cancelled') {
    await cancelInvoiceById(invoiceId, body.cancellationReason);

    return (await getInvoiceFn(invoiceId)) as UpdateInvoiceResponse;
  }

  if (body.status && body.status !== 'draft') {
    return await issueInvoiceFn(invoiceId);
  }

  return (await getInvoiceFn(invoiceId)) as UpdateInvoiceResponse;
}

async function issueInvoiceFn(
  invoiceId: string
): Promise<IssueInvoiceResponse> {
  const clinicId = await getActiveClinicId();

  await requireConvexClient().mutation(
    convexApi.invoices.issue,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.issue>>({
      clinicId,
      invoiceId
    })
  );

  return (await getInvoiceFn(invoiceId)) as IssueInvoiceResponse;
}

async function cancelInvoiceById(
  invoiceId: string,
  cancellationReason?: string
) {
  const clinicId = await getActiveClinicId();

  await requireConvexClient().mutation(
    convexApi.invoices.cancel,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.cancel>>({
      cancellationReason,
      clinicId,
      invoiceId
    })
  );
}

async function cancelInvoiceFn(
  invoiceId: string,
  cancellationReason?: string
): Promise<CancelInvoiceResponse> {
  await cancelInvoiceById(invoiceId, cancellationReason);
  const invoice = await getInvoiceFn(invoiceId);

  return {
    ...invoice,
    refundedAmount: 0
  } as CancelInvoiceResponse;
}

async function addInvoicePaymentFn(
  invoiceId: string,
  body: AddInvoicePaymentRequest
): Promise<AddInvoicePaymentResponse> {
  const clinicId = await getActiveClinicId();
  const invoice = await getInvoiceFn(invoiceId);
  const response = await requireConvexClient().mutation(
    convexApi.payments.create,
    castConvexArgs<FunctionArgs<typeof convexApi.payments.create>>({
      amount: parseAmount(body.amount),
      clinicId,
      invoiceId,
      method: mapPaymentMethod(body.paymentMethod),
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      paidAt: body.receivedAt ? new Date(body.receivedAt).getTime() : undefined,
      paidByPatientId:
        typeof body.paidByPatientId === 'string'
          ? body.paidByPatientId
          : invoice.patientId
    })
  );
  const freshInvoice = await getInvoiceFn(invoiceId);
  const payment = freshInvoice.payments?.find(
    (currentPayment) => currentPayment.id === response.paymentId
  );

  if (!payment) {
    throw new Error('No payment returned from add invoice payment');
  }

  return payment as AddInvoicePaymentResponse;
}

async function updateInvoicePaymentFn(
  invoiceId: string,
  paymentId: string,
  body: { amount: number | string }
): Promise<AddInvoicePaymentResponse> {
  const clinicId = await getActiveClinicId();

  await requireConvexClient().mutation(
    convexApi.payments.update,
    castConvexArgs<FunctionArgs<typeof convexApi.payments.update>>({
      amount: parseAmount(body.amount),
      clinicId,
      paymentId
    })
  );
  const freshInvoice = await getInvoiceFn(invoiceId);
  const payment = freshInvoice.payments?.find(
    (currentPayment) => currentPayment.id === paymentId
  );

  if (!payment) {
    throw new Error('No payment returned from update invoice payment');
  }

  return payment as AddInvoicePaymentResponse;
}

async function deleteInvoicePaymentFn(invoiceId: string, paymentId: string) {
  void invoiceId;
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.payments.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.payments.remove>>({
      clinicId,
      paymentId
    })
  );
}

async function deleteInvoiceFn(invoiceId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.invoices.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.invoices.remove>>({
      clinicId,
      invoiceId
    })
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
