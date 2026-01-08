import type { CalendarEvent } from '@/@types/common/big-calendar';
import { create } from 'zustand';

export type AppointmentStatus = 'registered' | 'confirmed' | 'cancelled' | 'completed';
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';
export type InvoiceStatus = 'draft' | 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

export interface AppointmentDetails extends CalendarEvent {
  reservationId: string;
  title?: string;
  status: AppointmentStatus;
  notes?: string;
  treatment?: string;
  billId?: string;
  billAmount?: number;
  paymentStatus?: PaymentStatus;
  patientPhone?: string;
  patientEmail?: string;
  patientAge?: number;
  patientBirthDate?: string;
  patientGender?: 'male' | 'female' | 'other';
  patientAddress?: string;
  invoiceId?: string;
  invoiceStatus?: InvoiceStatus;
}

export interface PaymentResult {
  amountPaid: number;
  amountReceived: number;
  changeMoney: number;
  paidAt: Date;
}

interface AppointmentDetailsDialogState {
  isOpen: boolean;
  appointment: AppointmentDetails | null;
  paymentResult: PaymentResult | null;
  open: (appointment: AppointmentDetails) => void;
  close: () => void;
  setPaymentResult: (result: PaymentResult) => void;
}

export const useAppointmentDetailsDialogStore = create<AppointmentDetailsDialogState>((set) => ({
  isOpen: false,
  appointment: null,
  paymentResult: null,
  open: (appointment) => set({ isOpen: true, appointment, paymentResult: null }),
  close: () => set({ isOpen: false, appointment: null, paymentResult: null }),
  setPaymentResult: (result) => set({ paymentResult: result })
}));
