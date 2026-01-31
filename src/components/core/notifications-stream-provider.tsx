import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef } from 'react';

import {
  addNotificationToCache,
  type NotificationResponse
} from '@/api/notifications';
import { permissionsKeys } from '@/api/permissions';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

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
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setConnectionStatus = useNotificationsStore(
    (state) => state.setConnectionStatus
  );
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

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
          addNotificationToCache(queryClient, notification);

          if (notification.type === 'permission_changed') {
            queryClient.invalidateQueries({ queryKey: permissionsKeys.all });
            toast.info(t('notifications.types.permissionChanged.title'), {
              description: t('notifications.types.permissionChanged.description')
            });
            navigate({ to: '/dashboard', replace: true });
          }
        } catch (error) {
          console.error('[SSE] Failed to parse notification data:', error);
        }
      });

      eventSource.addEventListener('connected', () => {
        console.debug('[SSE] Server confirmed connection');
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
  }, [queryClient, setConnectionStatus, navigate, t]);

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
