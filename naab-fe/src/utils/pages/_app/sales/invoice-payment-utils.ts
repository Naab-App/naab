import type { PaymentPreviewHint } from '@/@types/pages/_app/sales/preview-payment';
import { i18n } from '@/integrations/i18n/config';
import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import { parseNumeric } from '@/utils/common/currency';

type InvoicePaymentWithTimestamp = Pick<InvoicePayment, 'receivedAt'>;
type InvoiceStatusTranslator = (key: string) => string;
type InvoicePaymentMethodTranslator = ReturnType<typeof i18n.getFixedT>;

export function getInvoiceStatusLabel(
  status: InvoiceListItem['status'],
  t: InvoiceStatusTranslator
): string {
  const key = `sales.table.tabs.${status}`;
  const label = t(key);

  return label === key ? status : label;
}

export function getInvoicePaymentTimestamp(
  payment: InvoicePaymentWithTimestamp
): number {
  return new Date(payment.receivedAt).getTime();
}

export function getLatestInvoicePayment<
  TPayment extends InvoicePaymentWithTimestamp
>(payments: TPayment[]): TPayment | null {
  return payments.reduce<TPayment | null>((latest, current) => {
    if (!latest) {
      return current;
    }

    return getInvoicePaymentTimestamp(current) >
      getInvoicePaymentTimestamp(latest)
      ? current
      : latest;
  }, null);
}

export function getInvoicePaymentReceiptNumber(
  payment: InvoicePayment | null
): string {
  if (!payment) {
    return '-';
  }

  const paymentWithNumber = payment as InvoicePayment & {
    paymentNumber?: number;
  };

  if (paymentWithNumber.paymentNumber) {
    return `PAYMENT-${paymentWithNumber.paymentNumber}`;
  }

  return payment.reference ?? payment.id;
}

export function isPrintableInvoicePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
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

function matchesPaymentHint(
  payment: InvoicePayment,
  paymentHint: PaymentPreviewHint
): boolean {
  const normalizedHintMethod = normalizePaymentMethod(
    paymentHint.paymentMethod
  );
  const paidAtMatches = paymentHint.paidAt
    ? getInvoicePaymentTimestamp(payment) === paymentHint.paidAt.getTime()
    : true;
  const amountMatches =
    typeof paymentHint.amountPaid !== 'number' ||
    Math.abs(parseNumeric(payment.amount) - paymentHint.amountPaid) < 0.001;
  const methodMatches =
    !normalizedHintMethod ||
    normalizePaymentMethod(payment.paymentMethod) === normalizedHintMethod;

  return paidAtMatches && amountMatches && methodMatches;
}

export function resolveInvoicePaymentMethodLabel(
  paymentMethod: string | null | undefined,
  t: InvoicePaymentMethodTranslator
): string {
  const trimmed = paymentMethod?.trim();
  if (!trimmed) {
    return '-';
  }

  const key = `sales.table.paymentHistory.methods.${trimmed}`;
  const label = t(key);

  return label === key ? trimmed : label;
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

  const paymentByHint = paymentHint
    ? printablePayments.find((payment) =>
        matchesPaymentHint(payment, paymentHint)
      )
    : null;

  if (paymentByHint) {
    return paymentByHint;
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
  const totalPaidAfterPayment =
    params.paymentHint && !params.selectedPayment
      ? totalPaid + amountApplied
      : totalPaid;

  return {
    amountApplied,
    remainingBalance: Math.max(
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
