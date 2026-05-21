export const INVOICE_LIST_STATUSES = ['pending', 'partial', 'paid'] as const;

export type InvoiceListStatus = (typeof INVOICE_LIST_STATUSES)[number];

export interface InvoiceAmounts {
  totalAmount: number;
  paidAmount: number;
}

export function mapLegacyInvoiceStatus(
  invoice: InvoiceAmounts | null | undefined
): InvoiceListStatus | null {
  if (!invoice) {
    return null;
  }

  if (invoice.totalAmount > 0 && invoice.paidAmount >= invoice.totalAmount) {
    return 'paid';
  }

  if (invoice.paidAmount > 0) {
    return 'partial';
  }

  return 'pending';
}

export type StoredPaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'credit';

export type ApiPaymentMethod =
  | StoredPaymentMethod
  | 'credit_card'
  | 'bank_transfer';

export function mapPaymentMethodToApi(method: string): ApiPaymentMethod {
  switch (method) {
    case 'card':
      return 'credit_card';
    case 'bank_transfer':
      return 'bank_transfer';
    case 'credit':
      return 'credit';
    case 'cash':
    default:
      return 'cash';
  }
}

export function mapPaymentMethodFromApi(
  method: ApiPaymentMethod | null | undefined
): StoredPaymentMethod {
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
