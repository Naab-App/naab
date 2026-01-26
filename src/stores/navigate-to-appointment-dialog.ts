import type { CalendarEvent } from '@/@types/common/big-calendar';
import { create } from 'zustand';

interface NavigateToAppointmentDialogState {
  isOpen: boolean;
  event: CalendarEvent | null;
  open: (event: CalendarEvent) => void;
  close: () => void;
}

export const useNavigateToAppointmentDialogStore =
  create<NavigateToAppointmentDialogState>((set) => ({
    isOpen: false,
    event: null,
    open: (event) => set({ isOpen: true, event }),
    close: () => set({ isOpen: false, event: null })
  }));
