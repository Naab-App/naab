import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { create } from 'zustand';

export interface TransferAppointmentData {
  event: CalendarEvent;
  fromDoctor: CalendarDoctor;
  toDoctor: CalendarDoctor;
  newStartDate: Date;
  newEndDate: Date;
}

interface TransferAppointmentDialogState {
  isOpen: boolean;
  transferData: TransferAppointmentData | null;
  isTransferring: boolean;
  open: (data: TransferAppointmentData) => void;
  close: () => void;
  setIsTransferring: (isTransferring: boolean) => void;
}

export const useTransferAppointmentDialogStore =
  create<TransferAppointmentDialogState>()((set) => ({
    isOpen: false,
    transferData: null,
    isTransferring: false,
    open: (data) =>
      set({
        isOpen: true,
        transferData: data,
        isTransferring: false
      }),
    close: () =>
      set({
        isOpen: false,
        transferData: null,
        isTransferring: false
      }),
    setIsTransferring: (isTransferring) => set({ isTransferring })
  }));
