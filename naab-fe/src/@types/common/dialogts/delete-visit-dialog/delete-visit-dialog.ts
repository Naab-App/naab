import type { CalendarEvent } from '@/@types/common/big-calendar';

export interface DeleteVisitDialogState {
  isOpen: boolean;
  events: CalendarEvent[];
  closeDialog: () => void;
  confirmDelete: () => void;
}
