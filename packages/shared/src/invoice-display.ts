export function formatInvoiceDisplayId(invoiceNumber: string): string {
  const raw = invoiceNumber.trim();
  if (raw.startsWith('INV-')) {
    return raw;
  }

  return `INV-${raw}`;
}

export function invoiceNumberOrDash(
  invoiceNumber: string | number | undefined | null
): string {
  if (invoiceNumber === undefined || invoiceNumber === null) {
    return '-';
  }

  const s = String(invoiceNumber).trim();
  if (s === '' || s === '-') {
    return '-';
  }

  return formatInvoiceDisplayId(s);
}
