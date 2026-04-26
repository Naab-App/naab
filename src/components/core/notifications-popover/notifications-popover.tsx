import { useCallback, useEffect, useState } from 'react';
import {
  type NotificationResponse,
  notifications as notificationHooks
} from '@/lib/convex/data/notifications';
import { handleConvexError } from '@/lib/errors';
import { BellIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { NotificationItem } from '@/components/core/notifications-popover/notification-item';
import { NotificationsHeader } from '@/components/core/notifications-popover/notifications-header';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { NOTIFICATIONS_POPOVER_LIMIT } from '@/constants/core/notifications-popover';
import { useDirection } from '@/hooks/common/direction';
import { useOpenAssignedVisitNotification } from '@/hooks/core/open-assigned-visit-notification';

const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;
const STAFF_ACTION_URL_PATTERN = /^\/staff\/([^/?#]+)/;
const STATIC_ACTION_ROUTES = [
  '/patients',
  '/reservations',
  '/staff',
  '/select-clinic'
] as const;
let hasLoggedNotificationsRenderStart = false;
const VISIT_NOTIFICATION_TYPES = new Set([
  'visit_assigned',
  'visit_shifted',
  'visit_cancelled_by_other',
  'visit_no_show_by_other'
]);

function isExternalActionUrl(actionUrl: string): boolean {
  return /^https?:\/\//.test(actionUrl);
}

function isVisitNotificationType(type: string): boolean {
  return VISIT_NOTIFICATION_TYPES.has(type);
}

async function navigateToInternalActionUrl(
  actionUrl: string,
  navigate: ReturnType<typeof useNavigate>
): Promise<boolean> {
  const patientMatch = PATIENT_ACTION_URL_PATTERN.exec(actionUrl);
  if (patientMatch?.[1]) {
    await navigate({
      to: '/patients/$patientId',
      params: {
        patientId: patientMatch[1]
      }
    });

    return true;
  }

  const staffMatch = STAFF_ACTION_URL_PATTERN.exec(actionUrl);
  if (staffMatch?.[1]) {
    await navigate({
      to: '/staff/$memberId',
      params: {
        memberId: staffMatch[1]
      }
    });

    return true;
  }

  const staticRoute = STATIC_ACTION_ROUTES.find((route) => route === actionUrl);
  if (staticRoute) {
    await navigate({ to: staticRoute });

    return true;
  }

  return false;
}

export function NotificationsContent() {
  const renderStartedAt =
    typeof performance !== 'undefined' ? Math.round(performance.now()) : null;
  if (!hasLoggedNotificationsRenderStart) {
    hasLoggedNotificationsRenderStart = true;
    // #region agent log
    fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '2ad89a'
      },
      body: JSON.stringify({
        sessionId: '2ad89a',
        runId: 'initial-2',
        hypothesisId: 'H3,H4',
        location:
          'src/components/core/notifications-popover/notifications-popover.tsx:90',
        message: 'notifications content render started',
        data: {
          renderStartedAt
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }
  const { t } = useTranslation();
  const direction = useDirection();
  const { close } = useDynamicPopover();
  const navigate = useNavigate();
  const notificationsQuery = notificationHooks.useGetNotifications({
    limit: NOTIFICATIONS_POPOVER_LIMIT
  });
  const unreadCountQuery = notificationHooks.useGetUnreadNotificationsCount();
  const openAssignedVisitNotification = useOpenAssignedVisitNotification();
  const markAsRead = notificationHooks.useMarkNotificationAsRead();
  const markAllAsRead = notificationHooks.useMarkAllNotificationsAsRead();
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = unreadCountQuery.data ?? 0;
  const [pendingNotificationIds, setPendingNotificationIds] = useState<
    string[]
  >([]);

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '2ad89a'
      },
      body: JSON.stringify({
        sessionId: '2ad89a',
        runId: 'initial-2',
        hypothesisId: 'H1,H4',
        location:
          'src/components/core/notifications-popover/notifications-popover.tsx:130',
        message: 'notifications content first effect committed',
        data: {
          renderStartedAt,
          effectPerformanceNow:
            typeof performance !== 'undefined'
              ? Math.round(performance.now())
              : null,
          notificationsPending: notificationsQuery.isPending,
          notificationsFetching: notificationsQuery.isFetching,
          notificationCount: notifications.length,
          unreadPending: unreadCountQuery.isPending,
          unreadFetching: unreadCountQuery.isFetching,
          unreadCount
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }, []);

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '2ad89a'
      },
      body: JSON.stringify({
        sessionId: '2ad89a',
        runId: 'initial',
        hypothesisId: 'H1,H3,H4',
        location:
          'src/components/core/notifications-popover/notifications-popover.tsx:105',
        message: 'notifications content committed',
        data: {
          renderStartedAt,
          commitPerformanceNow:
            typeof performance !== 'undefined'
              ? Math.round(performance.now())
              : null,
          notificationsPending: notificationsQuery.isPending,
          notificationsFetching: notificationsQuery.isFetching,
          notificationCount: notifications.length,
          unreadPending: unreadCountQuery.isPending,
          unreadFetching: unreadCountQuery.isFetching,
          unreadCount
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }, [
    notifications.length,
    notificationsQuery.isFetching,
    notificationsQuery.isPending,
    renderStartedAt,
    unreadCount,
    unreadCountQuery.isFetching,
    unreadCountQuery.isPending
  ]);

  const markNotificationAsRead = useCallback(
    async (notification: NotificationResponse) => {
      if (
        notification.isRead ||
        pendingNotificationIds.includes(notification._id)
      ) {
        return;
      }

      setPendingNotificationIds((current) => [...current, notification._id]);

      try {
        await markAsRead.mutateAsync(notification._id);
      } catch (error) {
        handleConvexError(error, { forceToast: true });
      } finally {
        setPendingNotificationIds((current) =>
          current.filter(
            (notificationId) => notificationId !== notification._id
          )
        );
      }
    },
    [markAsRead, pendingNotificationIds]
  );

  const handleNotificationClick = useCallback(
    async (notification: NotificationResponse) => {
      if (!notification.isRead) {
        await markNotificationAsRead(notification);
      }

      if (!notification.actionUrl) {
        return;
      }

      close();

      if (isVisitNotificationType(notification.type)) {
        const openedVisit = await openAssignedVisitNotification(notification);
        if (openedVisit) {
          return;
        }
      }

      if (isExternalActionUrl(notification.actionUrl)) {
        window.location.assign(notification.actionUrl);

        return;
      }

      try {
        const didNavigate = await navigateToInternalActionUrl(
          notification.actionUrl,
          navigate
        );
        if (!didNavigate) {
          window.location.assign(notification.actionUrl);
        }
      } catch (error) {
        handleConvexError(error, { forceToast: true });
      }
    },
    [close, markNotificationAsRead, navigate, openAssignedVisitNotification]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (markAllAsRead.isPending || unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead.mutateAsync(undefined);
    } catch (error) {
      handleConvexError(error, { forceToast: true });
    }
  }, [markAllAsRead, unreadCount]);

  return (
    <div>
      <NotificationsHeader
        unreadCount={unreadCount}
        isMarkAllPending={markAllAsRead.isPending}
        onMarkAllAsRead={handleMarkAllAsRead}
      />
      <div
        className="overflow-y-auto overscroll-contain md:max-h-96"
        style={{ direction }}
      >
        {notificationsQuery.isPending ? (
          <div className="flex justify-center p-6">
            <LoadingSpinner size="xs" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="flex flex-col gap-2 bg-background-base p-2">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                isMarkingAsRead={pendingNotificationIds.includes(
                  notification._id
                )}
                onClick={handleNotificationClick}
                onMarkAsRead={markNotificationAsRead}
                isActionable={!!notification.actionUrl}
              />
            ))}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BellIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>{t('notifications.empty')}</EmptyTitle>
              <EmptyDescription>
                {t('notifications.emptyDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </div>
  );
}
