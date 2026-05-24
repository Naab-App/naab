import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';
import { getTrimmedName } from '@/utils/common/trimmed-string';

interface InvoiceBillToDetails {
  billToName: string;
  billToPhone: string | null;
  isBillingToFamilyHead: boolean;
}

function getPatientDisplayName(
  patient: InvoiceListItem['patient'] | null | undefined
): string {
  return getTrimmedName(patient?.fullName) ?? '-';
}

function formatPatientPhone(
  patient: InvoiceListItem['patient'] | null | undefined
): string | null {
  if (!patient || !('phone' in patient)) {
    return null;
  }

  const phone = patient.phone;
  if (typeof phone !== 'string') {
    return null;
  }

  const trimmed = phone.trim();
  if (!trimmed) {
    return null;
  }

  return formatIsraelPalestinePhoneForLocalListDisplay(trimmed);
}

export function resolveInvoiceBillToDetails(
  invoice: InvoiceListItem
): InvoiceBillToDetails {
  const invoicePatient = invoice.patient ?? null;
  const patientName = getPatientDisplayName(invoicePatient);
  const familyHeadName = getTrimmedName(invoice.familyHeadPatient?.fullName);
  const billingPatient = invoice.billingPatient;

  const isBillingToFamilyHead =
    (!!billingPatient?.id &&
      !!invoicePatient?.id &&
      billingPatient.id !== invoicePatient.id) ||
    (!billingPatient?.fullName &&
      !!familyHeadName &&
      familyHeadName !== patientName);

  const billToName =
    getTrimmedName(billingPatient?.fullName) ??
    familyHeadName ??
    patientName;

  return {
    billToName,
    billToPhone: isBillingToFamilyHead ? null : formatPatientPhone(invoicePatient),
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
