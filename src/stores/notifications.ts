import { create } from 'zustand';

interface NotificationsState {
  isOpen: boolean;
  hasNewNotification: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setHasNewNotification: (value: boolean) => void;
}

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  isOpen: false,
  hasNewNotification: false,
  open: () => set((state) => (state.isOpen ? state : { isOpen: true })),
  close: () => set((state) => (state.isOpen ? { isOpen: false } : state)),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  setHasNewNotification: (value: boolean) =>
    set((state) =>
      state.hasNewNotification === value ? state : { hasNewNotification: value }
    )
}));
