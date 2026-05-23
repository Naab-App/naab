import type { ReactNode } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import {
  CheckCircleIcon,
  ClockIcon,
  PercentIcon
} from '@phosphor-icons/react';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

export const INVOICE_STATUS_META = {
  pending: {
    variant: 'warning' as BadgeVariant,
    icon: <ClockIcon weight="bold" />
  },
  partial: {
    variant: 'default' as BadgeVariant,
    icon: <PercentIcon weight="bold" />
  },
  paid: {
    variant: 'success' as BadgeVariant,
    icon: <CheckCircleIcon weight="bold" />
  }
} satisfies Record<string, { variant: BadgeVariant; icon: ReactNode }>;

export function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';

  return patient.fullName;
}

function pickDentistName(value: unknown): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const dentistName = (value as { dentistName?: unknown }).dentistName;
  if (typeof dentistName !== 'string') {
    return null;
  }

  const normalized = dentistName.trim();

  return normalized.length > 0 ? normalized : null;
}

export function getInvoiceDentistName(invoice: InvoiceListItem): string {
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const visitDetails = invoiceRecord.visitDetails;
  const dentistName = [
    invoiceRecord.visit,
    ...(Array.isArray(invoiceRecord.visits) ? invoiceRecord.visits : []),
    ...(Array.isArray(visitDetails) ? visitDetails : [visitDetails])
  ]
    .map(pickDentistName)
    .find((name): name is string => !!name);

  return dentistName ?? '-';
}

export function isNewInvoice(createdAt: string): boolean {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffInHours =
    (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);

  return diffInHours < 24;
}

export function invoiceHasOrderItemsForPreview(invoice: InvoiceListItem): boolean {
  const invoiceRecord = invoice as InvoiceListItem & {
    hasTreatments?: boolean;
    treatmentCount?: number;
  };

  return (
    invoiceRecord.hasTreatments === true ||
    (invoiceRecord.treatmentCount ?? 0) > 0 ||
    (invoice.treatments?.length ?? 0) > 0
  );
}
