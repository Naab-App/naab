import type {
  AddInvoicePaymentRequest,
  AddInvoiceSplitPaymentRequest,
  InvoiceListItem,
  InvoicePersonSummary
} from '@/lib/convex/data/invoices';
import { parseNumeric } from '@/utils/common/currency';

export interface PaymentDialogVisit {
  id: string;
  title: string | null | undefined;
  startTime: Date | string | null;
  dentistName?: string | null;
}

export interface InvoiceTreatment {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number;
  quantity: number;
}

export type PaymentDialogPaymentMethod = 'cash' | 'credit_card' | 'credit' | null;

export interface PaymentDialogResult {
  amountPaid: number;
  amountReceived: number;
  changeMoney: number;
  paymentMethod: PaymentDialogPaymentMethod;
  paidAt: Date;
}

type InvoiceParty =
  | InvoicePersonSummary
  | NonNullable<InvoiceListItem['patient']>;

interface InvoiceLineItemSource {
  visits?: PaymentDialogVisit[];
  treatments?: Array<{
    id: string;
    treatmentName: string;
    toothNumber: number;
    effectivePrice: number | string | null | undefined;
    quantity?: number | string | null;
  }>;
  totalDurationMinutes?: number | null;
}

export interface PaymentDialogAmounts {
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  remainingAmount: number;
  amountDue: number;
  hasPayableAmount: boolean;
  totalPaidAmount: number;
  paymentTargetAmount: number;
  patientBalancePaymentAmount: number;
  usedPatientBalanceAmount: number;
  directPaymentAmountDue: number;
  directPaymentAmountReceived: number;
  paymentChangeAmount: number;
  canUsePatientBalance: boolean;
  showUseCreditsControl: boolean;
}

function getInvoiceUpdatedAtTime(invoice: Pick<InvoiceListItem, 'updatedAt'>) {
  const time = Date.parse(invoice.updatedAt);

  return Number.isFinite(time) ? time : 0;
}

export function isInvoiceAtLeastAsFresh(
  candidate: InvoiceListItem,
  current: InvoiceListItem
) {
  return getInvoiceUpdatedAtTime(candidate) >= getInvoiceUpdatedAtTime(current);
}

function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function normalizeInvoiceTreatmentQuantity(
  quantity: number | string | null | undefined
) {
  return Math.max(1, Math.floor(parseNumeric(quantity ?? 1)));
}

export function resolvePaymentDialogInvoice(params: {
  detailedInvoice: InvoiceListItem | undefined;
  paymentDataInvoice: InvoiceListItem | null;
  mutationInvoice: InvoiceListItem | undefined;
}): InvoiceListItem | null {
  const { detailedInvoice, paymentDataInvoice, mutationInvoice } = params;

  const baseInvoice =
    detailedInvoice &&
    paymentDataInvoice &&
    isInvoiceAtLeastAsFresh(detailedInvoice, paymentDataInvoice)
      ? detailedInvoice
      : detailedInvoice
        ? detailedInvoice
        : paymentDataInvoice;

  if (
    baseInvoice &&
    mutationInvoice?.id === baseInvoice.id &&
    isInvoiceAtLeastAsFresh(mutationInvoice, baseInvoice)
  ) {
    return mutationInvoice;
  }

  return baseInvoice;
}

export function resolvePaymentDialogBilling(params: {
  invoice: InvoiceListItem | null;
  selectedPatientId: string;
}) {
  const invoicePatient: InvoiceParty | null = params.invoice?.patient ?? null;
  const familyHeadPatient: InvoiceParty | null =
    params.invoice?.familyHeadPatient ?? null;
  const billingPatient: InvoiceParty | null =
    params.selectedPatientId === familyHeadPatient?.id
      ? familyHeadPatient
      : invoicePatient;
  const payerAvailableBalance = Math.max(
    0,
    parseNumeric(billingPatient?.availableBalance)
  );
  const canToggleBillingPatient = !!(
    params.invoice?.id &&
    invoicePatient?.id &&
    familyHeadPatient?.id &&
    familyHeadPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHead = !!(
    canToggleBillingPatient && billingPatient?.id === familyHeadPatient?.id
  );

  return {
    invoicePatient,
    familyHeadPatient,
    billingPatient,
    payerAvailableBalance,
    canToggleBillingPatient,
    isBillingToFamilyHead
  };
}

export function computePaymentDialogAmounts(params: {
  invoice: InvoiceListItem | null;
  paymentResult: PaymentDialogResult | null;
  cashAmount: string;
  paymentMethod: PaymentDialogPaymentMethod;
  isPatientBalanceEnabled: boolean;
  isInvoiceLoading: boolean;
  isUpdatingBillingPatient: boolean;
  payerAvailableBalance: number;
}): PaymentDialogAmounts {
  const subtotal = params.invoice
    ? parseNumeric(params.invoice.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = params.invoice
    ? parseNumeric(params.invoice.paidAmount)
    : 0;
  const remainingAmount = params.invoice
    ? Math.max(
        0,
        params.invoice.balance === null ||
          params.invoice.balance === undefined
          ? total - paidAmount
          : parseNumeric(params.invoice.balance)
      )
    : 0;
  const amountDue =
    params.invoice?.status === 'paid' ? 0 : remainingAmount;
  const hasPayableAmount = amountDue > 0;
  const totalPaidAmount = Math.min(
    total,
    paidAmount + (params.paymentResult?.amountPaid ?? 0)
  );
  const cashAmountValue = parseFloat(params.cashAmount);
  const tenderedAmount =
    params.cashAmount === '' || Number.isNaN(cashAmountValue)
      ? amountDue
      : cashAmountValue;
  const paymentTargetAmount = Math.min(
    tenderedAmount > 0 ? tenderedAmount : amountDue,
    amountDue
  );
  const patientBalancePaymentAmount = Math.min(
    paymentTargetAmount,
    params.payerAvailableBalance
  );
  const usedPatientBalanceAmount = params.isPatientBalanceEnabled
    ? patientBalancePaymentAmount
    : 0;
  const directPaymentAmountDue = Math.max(
    paymentTargetAmount - usedPatientBalanceAmount,
    0
  );
  const directPaymentAmountReceived = Math.max(
    tenderedAmount - usedPatientBalanceAmount,
    0
  );
  const paymentChangeAmount =
    params.paymentMethod === 'credit_card'
      ? 0
      : Math.max(directPaymentAmountReceived - directPaymentAmountDue, 0);
  const canUsePatientBalance =
    !params.isInvoiceLoading &&
    !params.isUpdatingBillingPatient &&
    hasPayableAmount &&
    patientBalancePaymentAmount > 0;
  const showUseCreditsControl =
    canUsePatientBalance ||
    (params.isPatientBalanceEnabled && patientBalancePaymentAmount > 0);

  return {
    subtotal,
    discount,
    total,
    paidAmount,
    remainingAmount,
    amountDue,
    hasPayableAmount,
    totalPaidAmount,
    paymentTargetAmount,
    patientBalancePaymentAmount,
    usedPatientBalanceAmount,
    directPaymentAmountDue,
    directPaymentAmountReceived,
    paymentChangeAmount,
    canUsePatientBalance,
    showUseCreditsControl
  };
}

export function buildSplitPaymentPayload(params: {
  invoice: InvoiceListItem;
  amounts: PaymentDialogAmounts;
  paymentMethod: PaymentDialogPaymentMethod;
  notes: string;
  isInvoiceLoading: boolean;
}): null | {
  invoiceId: string;
  body: AddInvoiceSplitPaymentRequest;
  result: PaymentDialogResult;
} {
  if (params.isInvoiceLoading || !params.amounts.hasPayableAmount) {
    return null;
  }

  const now = new Date();
  const receivedAt = now.toISOString();
  const directPaymentMethod: NonNullable<
    AddInvoicePaymentRequest['paymentMethod']
  > =
    params.paymentMethod === 'credit_card' ? 'credit_card' : 'cash';
  const amountPaid = params.amounts.paymentTargetAmount;
  const entries: AddInvoiceSplitPaymentRequest['entries'] = [];

  if (params.amounts.usedPatientBalanceAmount > 0) {
    entries.push({
      amount: params.amounts.usedPatientBalanceAmount.toFixed(2),
      paymentMethod: 'credit',
      notes: params.notes || undefined,
      receivedAt
    });
  }

  if (params.amounts.directPaymentAmountDue > 0) {
    entries.push({
      amount: params.amounts.directPaymentAmountDue.toFixed(2),
      paymentMethod: directPaymentMethod,
      notes: params.notes || undefined,
      receivedAt
    });
  }

  if (entries.length === 0) {
    return null;
  }

  const resultPaymentMethod: PaymentDialogPaymentMethod =
    params.amounts.directPaymentAmountDue > 0
      ? directPaymentMethod === 'credit_card'
        ? 'credit_card'
        : 'cash'
      : 'credit';

  return {
    invoiceId: params.invoice.id,
    body: { entries },
    result: {
      amountPaid,
      amountReceived: amountPaid + params.amounts.paymentChangeAmount,
      changeMoney: params.amounts.paymentChangeAmount,
      paymentMethod: resultPaymentMethod,
      paidAt: now
    }
  };
}

export function derivePaymentDialogResult(params: {
  invoice: InvoiceListItem | null;
  paidAmount: number;
  paymentResult: PaymentDialogResult | null;
}): PaymentDialogResult | null {
  if (params.paymentResult) {
    return params.paymentResult;
  }

  if (!params.invoice || params.invoice.status !== 'paid') {
    return null;
  }

  const payments = params.invoice.payments?.filter(isPrintablePayment) ?? [];
  const latestPayment = payments.reduce<null | { receivedAt: string }>(
    (latest, current) => {
      if (!latest) return current;

      return new Date(current.receivedAt).getTime() >
        new Date(latest.receivedAt).getTime()
        ? current
        : latest;
    },
    null
  );
  const paidAt = latestPayment
    ? new Date(latestPayment.receivedAt)
    : new Date(params.invoice.updatedAt);

  return {
    amountPaid: params.paidAmount,
    amountReceived: params.paidAmount,
    changeMoney: 0,
    paymentMethod: null,
    paidAt
  };
}

export function mapPaymentDialogVisits(
  invoice: InvoiceListItem | null
): PaymentDialogVisit[] {
  const source = invoice as InvoiceLineItemSource | null;
  const passedVisits = source?.visits ?? [];

  return passedVisits.map((visit) => ({
    id: visit.id,
    title: visit.title,
    startTime: visit.startTime,
    dentistName: visit.dentistName
  }));
}

export function mapPaymentDialogTreatments(
  invoice: InvoiceListItem | null
): InvoiceTreatment[] {
  const source = invoice as InvoiceLineItemSource | null;
  const passedTreatments = source?.treatments ?? [];

  return passedTreatments.map((treatment) => ({
    id: treatment.id,
    treatmentName: treatment.treatmentName,
    toothNumber: treatment.toothNumber,
    effectivePrice: parseNumeric(treatment.effectivePrice),
    quantity: normalizeInvoiceTreatmentQuantity(treatment.quantity)
  }));
}

export function getPaymentDialogTotalDurationMinutes(
  invoice: InvoiceListItem | null
) {
  const source = invoice as InvoiceLineItemSource | null;

  return source?.totalDurationMinutes ?? 0;
}
