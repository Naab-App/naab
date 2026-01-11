import type {
  NotificationResponse,
  NotificationType
} from '@/api/notifications';
import { create } from 'zustand';

export type { NotificationType };

export type SSEConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface Notification {
  id: string;
  type: NotificationType;
  titleKey: string;
  descriptionKey: string;
  metadata?: Record<string, string | number> | null;
  createdAt: string | Date;
  isRead: boolean;
}

interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isOpen: boolean;
  connectionStatus: SSEConnectionStatus;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setNotifications: (notifications: NotificationResponse[]) => void;
  addNotification: (notification: NotificationResponse) => void;
  setUnreadCount: (count: number) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  setConnectionStatus: (status: SSEConnectionStatus) => void;
  reset: () => void;
}

function mapNotificationResponse(n: NotificationResponse): Notification {
  return {
    id: n.id,
    type: n.type,
    titleKey: n.titleKey,
    descriptionKey: n.descriptionKey,
    metadata: n.metadata,
    createdAt: n.createdAt,
    isRead: n.isRead
  };
}

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  notifications: [],
  unreadCount: 0,
  isOpen: false,
  connectionStatus: 'disconnected',
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  setConnectionStatus: (status: SSEConnectionStatus) =>
    set({ connectionStatus: status }),
  setNotifications: (notifications: NotificationResponse[]) =>
    set({
      notifications: notifications.map(mapNotificationResponse),
      unreadCount: notifications.filter((n) => !n.isRead).length
    }),
  addNotification: (notification: NotificationResponse) =>
    set((state) => {
      const exists = state.notifications.some((n) => n.id === notification.id);
      if (exists) return state;
      return {
        notifications: [
          mapNotificationResponse(notification),
          ...state.notifications
        ],
        unreadCount: state.unreadCount + (notification.isRead ? 0 : 1)
      };
    }),
  setUnreadCount: (count: number) => set({ unreadCount: count }),
  markAsRead: (id: string) =>
    set((state) => {
      const notifications = state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      );
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length
      };
    }),
  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0
    })),
  reset: () =>
    set({
      notifications: [],
      unreadCount: 0,
      isOpen: false
    })
}));
