import { create } from 'zustand';

export type SSEConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

interface NotificationsState {
  isOpen: boolean;
  connectionStatus: SSEConnectionStatus;
  hasNewNotification: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setConnectionStatus: (status: SSEConnectionStatus) => void;
  setHasNewNotification: (value: boolean) => void;
}

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  isOpen: false,
  connectionStatus: 'disconnected',
  hasNewNotification: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  setConnectionStatus: (status: SSEConnectionStatus) =>
    set({ connectionStatus: status }),
  setHasNewNotification: (value: boolean) => set({ hasNewNotification: value })
}));
