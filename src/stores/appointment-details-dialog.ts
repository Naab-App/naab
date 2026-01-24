import type { CalendarEvent } from '@/@types/common/big-calendar';
import { create } from 'zustand';

export type AppointmentStatus =
  | 'registered'
  | 'confirmed'
  | 'cancelled'
  | 'completed';
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';
export type InvoiceStatus =
  | 'draft'
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';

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

interface AppointmentDetailsDialogState {
  isOpen: boolean;
  appointment: AppointmentDetails | null;
  open: (appointment: AppointmentDetails) => void;
  close: () => void;
}

export const useAppointmentDetailsDialogStore =
  create<AppointmentDetailsDialogState>((set) => ({
    isOpen: false,
    appointment: null,
    open: (appointment) => set({ isOpen: true, appointment }),
    close: () => set({ isOpen: false, appointment: null })
  }));
