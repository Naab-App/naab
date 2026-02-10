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
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  setHasNewNotification: (value: boolean) => set({ hasNewNotification: value })
}));
