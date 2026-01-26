import type { InvoiceListItem } from '@/api/invoices/types';
import { create } from 'zustand';

import type { AppointmentDetails } from '@/stores/appointment-details-dialog';

interface PaymentDialogState {
  isOpen: boolean;
  invoice: InvoiceListItem | null;
  defaultStep: number;
  source: 'sales' | 'appointments';
  appointmentDetails: AppointmentDetails | null;
  open: (invoice: InvoiceListItem) => void;
  openFromAppointmentDetails: (
    appointment: AppointmentDetails,
    invoice: InvoiceListItem
  ) => void;
  setAppointmentDetails: (appointment: AppointmentDetails) => void;
  close: () => void;
}

export const usePaymentDialogStore = create<PaymentDialogState>((set) => ({
  isOpen: false,
  invoice: null,
  defaultStep: 0,
  source: 'sales',
  appointmentDetails: null,
  open: (invoice) => {
    const shouldOpenOnSuccessStep = invoice.status === 'paid';
    set({
      isOpen: true,
      invoice,
      defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
      source: 'sales',
      appointmentDetails: null
    });
  },
  openFromAppointmentDetails: (appointment, invoice) => {
    set({
      isOpen: true,
      invoice,
      defaultStep: 0,
      source: 'appointments',
      appointmentDetails: appointment
    });
  },
  setAppointmentDetails: (appointment) =>
    set({
      appointmentDetails: appointment
    }),
  close: () =>
    set({
      isOpen: false,
      invoice: null,
      defaultStep: 0,
      source: 'sales',
      appointmentDetails: null
    })
}));
