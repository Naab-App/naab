/** Prefix stored invoice codes for display (e.g. raw `A1B2` → `INV-A1B2`). */
export function formatInvoiceDisplayId(invoiceNumber: string): string {
  const raw = invoiceNumber.trim();
  if (raw.startsWith('INV-')) {
    return raw;
  }

  return `INV-${raw}`;
}

/** Use in UI when the value may be missing; avoids turning placeholders into `INV--`. */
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
