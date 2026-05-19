import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import { getTrimmedName } from '@/utils/common/trimmed-string';

interface InvoiceBillToDetails {
  billToName: string;
  billToPhone: string | null;
  isBillingToFamilyHead: boolean;
}

function getInvoiceFamilyHeadName(
  invoice: InvoiceListItem
): string | null {
  return getTrimmedName(invoice.familyHeadPatient?.fullName);
}

function getInvoicePatientFullName(
  patient: InvoiceListItem['patient']
): string {
  if (!patient) {
    return '-';
  }

  return patient.fullName;
}

function getInvoicePatientPhone(
  patient: InvoiceListItem['patient'] | null | undefined
): string | null {
  const patientRecord = patient as { phone?: string | null } | undefined;
  if (patientRecord?.phone && typeof patientRecord.phone === 'string') {
    return formatIsraelPalestinePhoneForLocalListDisplay(patientRecord.phone);
  }

  return null;
}

export function resolveInvoiceBillToDetails(
  invoice: InvoiceListItem
): InvoiceBillToDetails {
  const familyHeadName = getInvoiceFamilyHeadName(invoice);
  const invoicePatient = invoice.patient ?? null;
  const invoicePatientName = getInvoicePatientFullName(invoicePatient);
  const billingPatient = invoice.billingPatient;
  const isBillingToFamilyHeadFromBillingPatient = !!(
    billingPatient?.id &&
    invoicePatient?.id &&
    billingPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHeadFromFamily =
    !billingPatient?.fullName &&
    !!(familyHeadName && familyHeadName !== invoicePatientName);
  const isBillingToFamilyHead =
    isBillingToFamilyHeadFromBillingPatient || isBillingToFamilyHeadFromFamily;
  const billToName =
    getTrimmedName(billingPatient?.fullName) ??
    familyHeadName ??
    invoicePatientName;

  return {
    billToName,
    billToPhone: isBillingToFamilyHead
      ? null
      : getInvoicePatientPhone(invoicePatient),
    isBillingToFamilyHead
  };
}

export function resolveReceiptPatientName(invoice: InvoiceListItem): string {
  return (
    getTrimmedName(invoice.patient?.fullName) ??
    getTrimmedName(invoice.billingPatient?.fullName) ??
    '-'
  );
}
