import type { CalendarEvent } from '@/@types/common/big-calendar';

export interface DeleteVisitDialogState {
  isOpen: boolean;
  isConfirming: boolean;
  events: CalendarEvent[];
  closeDialog: () => void;
  confirmDelete: () => void;
}
