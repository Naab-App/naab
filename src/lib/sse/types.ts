import type { NotificationResponse } from '@/api/notifications/types';

export interface SSEEventMap {
  connected: { userId: string; organizationId: string; timestamp: number };
  notification: NotificationResponse;
  permission_changed: { timestamp: number };
  data_invalidate: {
    entity: string;
    action: 'created' | 'updated' | 'deleted';
    id?: string;
    timestamp?: number;
  };
}

export type SSEEventType = keyof SSEEventMap;

export type SSEConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'failed';

export type SSEEventHandler<T extends SSEEventType> = (
  data: SSEEventMap[T]
) => void;
