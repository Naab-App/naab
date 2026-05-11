export interface PaymentPDFLabels {
  patient: string;
  paymentInformation: string;
  invoiceNumber: string;
  paymentMethod: string;
  receiptNumber: string;
  paymentDate: string;
  status: string;
  summary: string;
  amountApplied: string;
  remainingBalanceAfterPayment: string;
  notes: string;
}

export interface PaymentPDFData {
  language: string;
  direction: 'ltr' | 'rtl';
  labels: PaymentPDFLabels;
  clinicName: string;
  clinicLogo?: string | null;
  patientName: string;
  invoiceNumber: string;
  paymentMethodLabel: string;
  receiptNumber: string;
  paymentDate: Date;
  invoiceStatusLabel: string;
  amountApplied: number;
  remainingBalance: number;
  notes?: string | null;
}
