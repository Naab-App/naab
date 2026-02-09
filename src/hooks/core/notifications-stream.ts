import { useEffect, useRef } from 'react';

import { api } from '@/api';
import {
  type NotificationResponse,
  addNotificationToCache
} from '@/api/notifications';
import { appEnv } from '@/config/env';
import { useQueryClient } from '@tanstack/react-query';
import { useBatcher } from '@tanstack/react-pacer';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useNotificationsStore } from '@/stores/notifications';

const SSE_ENDPOINT = `${appEnv.VITE_API_BASE_URL}/api/v1/notifications/stream`;
const RECONNECT_DELAY = 5000;

type StreamNotification = Omit<NotificationResponse, 'type'> & {
  type: NotificationResponse['type'] | 'export_ready';
};

export function useNotificationsStream() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setConnectionStatus = useNotificationsStore(
    (state) => state.setConnectionStatus
  );
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );
  const exportInvalidationBatcher = useBatcher(
    (_notificationIds: string[]) => {
      queryClient.invalidateQueries({ queryKey: api.exports.keys.lists() });
    },
    {
      wait: 300,
      maxSize: 20
    },
    () => null
  );

  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  useEffect(() => {
    const connect = () => {
      if (eventSourceRef.current?.readyState === EventSource.OPEN) return;

      setConnectionStatus('connecting');

      const eventSource = new EventSource(SSE_ENDPOINT, {
        withCredentials: true
      });

      eventSource.onopen = () => {
        setConnectionStatus('connected');
        clearTimeout(reconnectTimeoutRef.current);
      };

      eventSource.addEventListener('notification', (event) => {
        let notification: StreamNotification;
        try {
          notification = JSON.parse(event.data) as StreamNotification;
        } catch {
          return;
        }

        addNotificationToCache(queryClient, notification as NotificationResponse);
        setHasNewNotification(true);

        if (notification.type === 'permission_changed') {
          queryClient.resetQueries({ queryKey: api.permissions.keys.all });
          toast.info(t('notifications.types.permissionChanged.title'));
          navigate({ to: '/dashboard', replace: true });
          return;
        }

        if (notification.type === 'export_ready') {
          exportInvalidationBatcher.addItem(notification.id);

          toast.success(t('notifications.types.exportReady.title'), {
            action: {
              label: t('reports.actions.open'),
              onClick: () => {
                navigate({ to: '/reports' });
              }
            }
          });
        }
      });

      eventSource.onerror = () => {
        setConnectionStatus('error');
        eventSource.close();
        eventSourceRef.current = null;

        if (!reconnectTimeoutRef.current) {
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectTimeoutRef.current = undefined;
            connect();
          }, RECONNECT_DELAY);
        }
      };

      eventSourceRef.current = eventSource;
    };

    connect();

    return () => {
      clearTimeout(reconnectTimeoutRef.current);
      eventSourceRef.current?.close();
      exportInvalidationBatcher.cancel();
      exportInvalidationBatcher.clear();
      setConnectionStatus('disconnected');
    };
  }, [
    exportInvalidationBatcher,
    queryClient,
    setConnectionStatus,
    setHasNewNotification,
    navigate,
    t
  ]);
}
