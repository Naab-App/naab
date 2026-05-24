export type PaymentMethodType = string;

export interface PaymentRecord {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethodType;
  receiptNumber: string;
  paidByPatientName: string;
  isReadOnly?: boolean;
}
