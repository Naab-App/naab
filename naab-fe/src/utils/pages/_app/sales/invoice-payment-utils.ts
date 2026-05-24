import type { PaymentPreviewHint } from '@/@types/pages/_app/sales/preview-payment';
import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import type { TFunction } from 'i18next';
import { parseNumeric } from '@/utils/common/currency';
import type { InvoicePrintSource } from '@/utils/pages/_app/sales/invoice-print-types';

const AMOUNT_MATCH_EPSILON = 0.001;

type InvoicePaymentWithTimestamp = Pick<InvoicePayment, 'receivedAt'>;
type PaymentHintMatchMode = 'full' | 'totals';

function translateSalesKey(
  t: TFunction,
  key: string,
  fallback: string
): string {
  const label = t(key);

  return label === key ? fallback : label;
}

function normalizePaymentMethod(
  value: string | null | undefined
): 'cash' | 'creditCard' | null {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (normalized === 'cash') {
    return 'cash';
  }

  if (normalized === 'credit_card' || normalized === 'creditcard') {
    return 'creditCard';
  }

  return null;
}

function findPaymentMatchingHint(
  payments: InvoicePayment[],
  paymentHint: PaymentPreviewHint
): InvoicePayment | undefined {
  return (
    payments.find((payment) =>
      matchesPaymentHint(payment, paymentHint, 'full')
    ) ??
    payments.find((payment) =>
      matchesPaymentHint(payment, paymentHint, 'totals')
    )
  );
}

function matchesPaymentHint(
  payment: InvoicePayment,
  paymentHint: PaymentPreviewHint,
  mode: PaymentHintMatchMode
): boolean {
  if (mode === 'totals' && typeof paymentHint.amountPaid !== 'number') {
    return false;
  }

  const paidAtMatches =
    mode === 'totals' ||
    !paymentHint.paidAt ||
    getInvoicePaymentTimestamp(payment) === paymentHint.paidAt.getTime();
  const amountMatches =
    typeof paymentHint.amountPaid !== 'number' ||
    Math.abs(parseNumeric(payment.amount) - paymentHint.amountPaid) <
      AMOUNT_MATCH_EPSILON;
  const normalizedHintMethod = normalizePaymentMethod(
    paymentHint.paymentMethod
  );
  const methodMatches =
    !normalizedHintMethod ||
    normalizePaymentMethod(payment.paymentMethod) === normalizedHintMethod;

  return paidAtMatches && amountMatches && methodMatches;
}

export function getInvoiceStatusLabel(
  status: InvoiceListItem['status'],
  t: TFunction
): string {
  return translateSalesKey(t, `sales.table.tabs.${status}`, status);
}

export function getInvoicePaymentTimestamp(
  payment: InvoicePaymentWithTimestamp
): number {
  return new Date(payment.receivedAt).getTime();
}

export function getLatestInvoicePayment<
  TPayment extends InvoicePaymentWithTimestamp
>(payments: TPayment[]): TPayment | null {
  if (payments.length === 0) {
    return null;
  }

  return payments.reduce((latest, current) =>
    getInvoicePaymentTimestamp(current) > getInvoicePaymentTimestamp(latest)
      ? current
      : latest
  );
}

function getInvoicePaymentMinuteKey(receivedAt: string): string | null {
  const timestamp = Date.parse(receivedAt);
  if (!Number.isFinite(timestamp)) {
    return null;
  }

  const date = new Date(timestamp);

  return [
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes()
  ].join(':');
}

export function shouldShowInvoicePaymentTime(
  payments: InvoicePaymentWithTimestamp[]
): boolean {
  if (payments.length === 0) {
    return false;
  }

  if (payments.length === 1) {
    return true;
  }

  const firstPaymentMinuteKey = getInvoicePaymentMinuteKey(
    payments[0].receivedAt
  );
  if (!firstPaymentMinuteKey) {
    return false;
  }

  return payments.every(
    (payment) =>
      getInvoicePaymentMinuteKey(payment.receivedAt) === firstPaymentMinuteKey
  );
}

export function resolveInvoicePaidAtDisplay(
  invoice: InvoicePrintSource | null | undefined
): { paidAt: Date; showPaidAtTime: boolean } {
  if (!invoice) {
    return { paidAt: new Date(), showPaidAtTime: false };
  }

  const payments = (invoice.payments ?? []).filter(isPrintableInvoicePayment);
  const latestPayment = getLatestInvoicePayment(payments);

  return {
    paidAt: resolvePaymentReceiptDate({
      invoice: invoice as InvoiceListItem,
      selectedPayment: latestPayment
    }),
    showPaidAtTime: shouldShowInvoicePaymentTime(payments)
  };
}

export function getInvoicePaymentReceiptNumber(
  payment: InvoicePayment | null
): string {
  if (!payment) {
    return '-';
  }

  if ('paymentNumber' in payment && payment.paymentNumber) {
    return `PAYMENT-${payment.paymentNumber}`;
  }

  return payment.reference ?? payment.id;
}

export function isPrintableInvoicePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function resolveInvoicePaymentMethodLabel(
  paymentMethod: string | null | undefined,
  t: TFunction
): string {
  const trimmed = paymentMethod?.trim();
  if (!trimmed) {
    return '-';
  }

  return translateSalesKey(
    t,
    `sales.table.paymentHistory.methods.${trimmed}`,
    trimmed
  );
}

export function resolvePaymentReceiptHint(
  invoice: InvoiceListItem,
  paymentHint: PaymentPreviewHint
): PaymentPreviewHint {
  const matchingPayment = findPaymentMatchingHint(
    invoice.payments ?? [],
    paymentHint
  );

  if (!matchingPayment) {
    return paymentHint;
  }

  return {
    ...paymentHint,
    paymentId: matchingPayment.id
  };
}

export function selectInvoicePaymentForReceipt(
  payments: InvoicePayment[],
  paymentHint?: PaymentPreviewHint
): InvoicePayment | null {
  const printablePayments = payments.filter(isPrintableInvoicePayment);

  if (printablePayments.length === 0) {
    return null;
  }

  if (paymentHint?.paymentId) {
    const paymentById = printablePayments.find(
      (payment) => payment.id === paymentHint.paymentId
    );

    if (paymentById) {
      return paymentById;
    }
  }

  if (paymentHint) {
    const paymentByHint = printablePayments.find((payment) =>
      matchesPaymentHint(payment, paymentHint, 'full')
    );

    if (paymentByHint) {
      return paymentByHint;
    }
  }

  return getLatestInvoicePayment(printablePayments);
}

export function resolveReceiptAmounts(params: {
  invoice: InvoiceListItem;
  selectedPayment: InvoicePayment | null;
  paymentHint?: PaymentPreviewHint;
}): { amountApplied: number; remainingBalance: number } {
  const invoiceTotal = parseNumeric(params.invoice.totalAmount);
  const totalPaid = parseNumeric(params.invoice.paidAmount);
  const selectedPaymentAmount = params.selectedPayment
    ? parseNumeric(params.selectedPayment.amount)
    : null;
  const amountApplied = Math.max(
    selectedPaymentAmount ?? params.paymentHint?.amountPaid ?? totalPaid,
    0
  );
  const paymentHint = params.paymentHint;
  const invoiceAlreadyIncludesHint =
    Boolean(paymentHint) &&
    !params.selectedPayment &&
    findPaymentMatchingHint(params.invoice.payments ?? [], paymentHint!) !==
      undefined;
  const totalPaidAfterPayment =
    paymentHint && !params.selectedPayment && !invoiceAlreadyIncludesHint
      ? totalPaid + amountApplied
      : totalPaid;
  const invoiceBalance =
    params.invoice.balance !== null && params.invoice.balance !== undefined
      ? parseNumeric(params.invoice.balance)
      : null;

  return {
    amountApplied,
    remainingBalance:
      invoiceBalance !== null && invoiceAlreadyIncludesHint
        ? Math.max(invoiceBalance, 0)
        : Math.max(
            invoiceTotal - Math.min(totalPaidAfterPayment, invoiceTotal),
            0
          )
  };
}

export function resolvePaymentReceiptDate(params: {
  invoice: InvoiceListItem;
  selectedPayment: InvoicePayment | null;
  paymentHint?: PaymentPreviewHint;
}): Date {
  if (params.selectedPayment?.receivedAt) {
    return new Date(params.selectedPayment.receivedAt);
  }

  return params.paymentHint?.paidAt ?? new Date(params.invoice.updatedAt);
}
