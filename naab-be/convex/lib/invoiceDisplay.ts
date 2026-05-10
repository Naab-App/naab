/** Human-facing invoice id as shown in exports and search (matches frontend). */
export function formatInvoiceDisplayId(invoiceNumber: string): string {
  const raw = invoiceNumber.trim();
  if (raw.startsWith('INV-')) {
    return raw;
  }

  return `INV-${raw}`;
}
