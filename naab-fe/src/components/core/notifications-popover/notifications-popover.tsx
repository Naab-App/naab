import { useCallback, useState } from 'react';
import {
  type NotificationResponse,
  notifications as notificationHooks
} from '@/lib/convex/data/notifications';
import { handleError } from '@/lib/errors';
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
import {
  NOTIFICATIONS_POPOVER_LIMIT,
  RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY,
  SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY,
  STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY
} from '@/constants/core/notifications-popover';
import { useDirection } from '@/hooks/common/direction';
import { useOpenAssignedVisitNotification } from '@/hooks/core/open-assigned-visit-notification';
import {
  getActionUrlSearchParam,
  getNotificationMetadataNumber,
  getNotificationMetadataString,
  getNotificationMetadataStringArray,
  getNotificationTargetId,
  getPatientIdFromActionUrl,
  PATIENT_ACTION_URL_PATTERN
} from '@/utils/core/notifications/notification-metadata';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

const STAFF_ACTION_URL_PATTERN = /^\/staff\/([^/?#]+)/;
const STATIC_ACTION_ROUTES = [
  '/patients',
  '/reservations',
  '/staff',
  '/select-clinic'
] as const;
const VISIT_NOTIFICATION_TYPES = new Set([
  'visit_assigned',
  'visit_shifted',
  'visit_cancelled_by_other',
  'visit_no_show_by_other'
]);

interface SalesNotificationTarget {
  invoiceId: string | null;
  paymentId: string | null;
  patientId: string | null;
}

interface ReservationsNotificationTarget {
  visitIds: string[];
  scheduledAt: number | null;
}

interface ExportNotificationTarget {
  exportJobId: string | null;
  entityType: 'expenses' | 'invoices' | 'payments' | null;
}

function resolveSalesNotificationTarget(
  notification: NotificationResponse
): SalesNotificationTarget {
  return {
    invoiceId: getNotificationMetadataString(notification, 'invoiceId'),
    paymentId: getNotificationMetadataString(notification, 'paymentId'),
    patientId:
      getNotificationMetadataString(notification, 'patientId') ??
      getPatientIdFromActionUrl(notification.actionUrl)
  };
}

function resolveReservationsNotificationTarget(
  notification: NotificationResponse
): ReservationsNotificationTarget {
  return {
    visitIds: getNotificationMetadataStringArray(notification, 'visitIds'),
    scheduledAt: getNotificationMetadataNumber(
      notification,
      'primaryScheduledAt'
    )
  };
}

function resolveExportNotificationTarget(
  notification: NotificationResponse
): ExportNotificationTarget {
  const entityType = getNotificationMetadataString(notification, 'entityType');

  return {
    exportJobId: getNotificationTargetId(notification, 'exportJobId'),
    entityType:
      entityType === 'expenses' ||
      entityType === 'invoices' ||
      entityType === 'payments'
        ? entityType
        : null
  };
}

function staffScrollTargetId(
  notification: NotificationResponse
): string | null {
  const id =
    getNotificationMetadataString(notification, 'affectedUserId') ??
    notification.entityId;
  if (!id) {
    return null;
  }

  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(
      STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY,
      id
    );
  }

  return id;
}

function prepareReservationsNotificationHighlight(
  target: ReservationsNotificationTarget
) {
  if (target.visitIds.length === 0 || typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY,
    JSON.stringify(target)
  );
}

async function navigateToSalesNotificationTarget(
  target: SalesNotificationTarget,
  navigate: ReturnType<typeof useNavigate>
): Promise<boolean> {
  if (target.invoiceId) {
    await navigate({
      to: '/sales',
      search: {
        tab: undefined,
        filters: undefined,
        highlightId: target.invoiceId,
        paymentId: target.paymentId ?? undefined
      }
    });

    return true;
  }

  if (target.patientId) {
    await navigate({
      to: '/patients/$patientId',
      params: { patientId: target.patientId }
    });

    return true;
  }

  return false;
}

async function navigateToExportNotificationTarget(
  target: ExportNotificationTarget,
  navigate: ReturnType<typeof useNavigate>
): Promise<boolean> {
  if (!target.exportJobId) {
    return false;
  }

  await navigate({
    to: '/reports',
    search: {
      tab: target.entityType ?? undefined,
      filters: undefined,
      highlightId: target.exportJobId
    }
  });

  return true;
}

async function navigateToTypedNotificationTarget(
  notification: NotificationResponse,
  navigate: ReturnType<typeof useNavigate>
): Promise<boolean> {
  switch (notification.type) {
    case 'payment_received':
    case 'invoice_created':
      return navigateToSalesNotificationTarget(
        notification.type === 'invoice_created'
          ? { ...resolveSalesNotificationTarget(notification), paymentId: null }
          : resolveSalesNotificationTarget(notification),
        navigate
      );

    case 'staff_added': {
      const memberId = staffScrollTargetId(notification);
      await navigate({
        to: '/staff',
        search: {
          tab: undefined,
          filters: undefined,
          memberId: memberId ?? undefined
        }
      });

      return true;
    }

    case 'staff_removed':
      await navigate({ to: '/staff' });

      return true;

    case 'clinic_invited': {
      const clinicId = getNotificationMetadataString(notification, 'clinicId');
      if (clinicId && typeof window !== 'undefined') {
        window.sessionStorage.setItem(
          SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY,
          clinicId
        );
      }
      await navigate({ to: '/select-clinic' });

      return true;
    }

    case 'visits_bulk_shifted':
      prepareReservationsNotificationHighlight(
        resolveReservationsNotificationTarget(notification)
      );
      await navigate({ to: '/reservations' });

      return true;

    case 'export_ready':
      return navigateToExportNotificationTarget(
        resolveExportNotificationTarget(notification),
        navigate
      );

    default:
      return false;
  }
}

async function navigateToInternalActionUrl(
  actionUrl: string,
  navigate: ReturnType<typeof useNavigate>
): Promise<boolean> {
  const patientMatch = PATIENT_ACTION_URL_PATTERN.exec(actionUrl);
  if (patientMatch?.[1]) {
    const visitId = getActionUrlSearchParam(actionUrl, 'visitId');
    if (visitId) {
      preparePatientVisitHighlight(visitId);
      await navigate({
        to: '/patients/$patientId',
        params: { patientId: patientMatch[1] },
        search: { tab: 'teeth-diagram', visitId }
      });

      return true;
    }

    await navigate({
      to: '/patients/$patientId',
      params: { patientId: patientMatch[1] }
    });

    return true;
  }

  const staffMatch = STAFF_ACTION_URL_PATTERN.exec(actionUrl);
  if (staffMatch?.[1]) {
    await navigate({
      to: '/staff/$memberId',
      params: { memberId: staffMatch[1] }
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
        handleError(error, { forceToast: true });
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
        void markNotificationAsRead(notification);
      }

      if (notification.type === 'trial_ending') {
        return;
      }

      if (!notification.actionUrl) {
        return;
      }

      close();

      if (VISIT_NOTIFICATION_TYPES.has(notification.type)) {
        const openedVisit = await openAssignedVisitNotification(notification);
        if (openedVisit) {
          return;
        }
      }

      if (/^https?:\/\//.test(notification.actionUrl)) {
        window.location.assign(notification.actionUrl);

        return;
      }

      try {
        const didNavigate =
          (await navigateToTypedNotificationTarget(notification, navigate)) ||
          (await navigateToInternalActionUrl(notification.actionUrl, navigate));
        if (!didNavigate) {
          window.location.assign(notification.actionUrl);
        }
      } catch (error) {
        handleError(error, { forceToast: true });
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
      handleError(error, { forceToast: true });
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
        className="flex flex-col overflow-y-auto overscroll-contain md:h-96 md:max-h-96"
        style={{ direction }}
      >
        {notificationsQuery.isPending ? (
          <div className="flex min-h-full flex-1 items-center justify-center p-6">
            <LoadingSpinner size="xs" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="flex min-h-full flex-col gap-2 bg-background-base p-2">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                isMarkingAsRead={pendingNotificationIds.includes(
                  notification._id
                )}
                onClick={handleNotificationClick}
                onMarkAsRead={markNotificationAsRead}
                isActionable={
                  !!notification.actionUrl &&
                  notification.type !== 'trial_ending'
                }
              />
            ))}
          </div>
        ) : (
          <Empty className="min-h-full">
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
