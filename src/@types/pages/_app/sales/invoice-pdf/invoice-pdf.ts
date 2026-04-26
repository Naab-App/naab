import type { InvoiceListItem } from '@/lib/convex/data/invoices';

export interface InvoiceTreatmentItem {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number;
}

export interface InvoicePDFLabels {
  issueDate: string;
  invoiceNumber: string;
  billTo: string;
  familyHeadBadge: string;
  treatmentInformation: string;
  status: string;
  treatment: string;
  price: string;
  noTreatmentsOnPlan: string;
  subtotal: string;
  tax: string;
  paid: string;
  total: string;
}

export interface InvoiceData {
  language: string;
  labels: InvoicePDFLabels;
  invoice: InvoiceListItem;
  treatments: InvoiceTreatmentItem[];
  billToName: string;
  billToPhone?: string | null;
  isBillingToFamilyHead: boolean;
  clinicName: string;
  clinicLogo?: string | null;
  treatmentCountLabel: string;
  subtotal: number;
  tax: number;
  total: number;
  invoiceDate: Date;
  dueDate?: Date;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  paidAmount?: number;
  statusLabel: string;
  paymentMethod?: string;
  paidAt?: Date;
}
