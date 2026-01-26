import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef } from 'react';

import {
  addNotificationToCache,
  type NotificationResponse,
  notificationsKeys
} from '@/api/notifications';
import { useQueryClient } from '@tanstack/react-query';

import { useNotificationsStore } from '@/stores/notifications';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const SSE_ENDPOINT = `${API_BASE_URL}/api/v1/notifications/stream`;
const RECONNECT_DELAY = 5000;

interface NotificationsStreamProviderProps {
  children: ReactNode;
}

export function NotificationsStreamProvider(
  props: NotificationsStreamProviderProps
) {
  const queryClient = useQueryClient();
  const addNotification = useNotificationsStore(
    (state) => state.addNotification
  );
  const setConnectionStatus = useNotificationsStore(
    (state) => state.setConnectionStatus
  );
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const isInitialConnectionRef = useRef(true);

  const connect = useCallback(() => {
    if (eventSourceRef.current?.readyState === EventSource.OPEN) {
      return;
    }

    setConnectionStatus('connecting');

    try {
      const eventSource = new EventSource(SSE_ENDPOINT, {
        withCredentials: true
      });

      eventSource.onopen = () => {
        console.debug('[SSE] Connection opened');
        setConnectionStatus('connected');
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      eventSource.addEventListener('notification', (event) => {
        try {
          const notification = JSON.parse(event.data) as NotificationResponse;
          console.debug('[SSE] Notification received:', notification.type);
          addNotification(notification);
          addNotificationToCache(queryClient, notification);
        } catch (error) {
          console.error('[SSE] Failed to parse notification data:', error);
        }
      });

      eventSource.addEventListener('connected', () => {
        console.debug('[SSE] Server confirmed connection');
        if (!isInitialConnectionRef.current) {
          queryClient.invalidateQueries({
            queryKey: notificationsKeys.unreadCount()
          });
        }
        isInitialConnectionRef.current = false;
      });

      eventSource.addEventListener('keepalive', () => {
        console.debug('[SSE] Keepalive received');
      });

      eventSource.onerror = (error) => {
        console.error('[SSE] Connection error:', error);
        setConnectionStatus('error');
        eventSource.close();
        eventSourceRef.current = null;

        if (!reconnectTimeoutRef.current) {
          console.debug(`[SSE] Reconnecting in ${RECONNECT_DELAY}ms...`);
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectTimeoutRef.current = null;
            connect();
          }, RECONNECT_DELAY);
        }
      };

      eventSourceRef.current = eventSource;
    } catch (error) {
      console.error('[SSE] Failed to create EventSource:', error);
      setConnectionStatus('error');
    }
  }, [queryClient, addNotification, setConnectionStatus]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setConnectionStatus('disconnected');
    console.debug('[SSE] Disconnected');
  }, [setConnectionStatus]);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return props.children;
}
