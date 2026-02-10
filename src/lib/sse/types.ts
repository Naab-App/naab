import type { NotificationResponse } from '@/api/notifications/types';

export interface SSEEventMap {
  notification: NotificationResponse;
  permission_changed: { timestamp: number };
  data_invalidate: {
    entity: string;
    action: 'created' | 'updated' | 'deleted';
    id?: string;
  };
}

export type SSEEventType = keyof SSEEventMap;

export type SSEConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export type SSEEventHandler<T extends SSEEventType> = (
  data: SSEEventMap[T]
) => void;
