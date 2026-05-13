import { useCallback, useState } from 'react';
import {
  type NotificationResponse,
  notifications as notificationHooks
} from '@/lib/convex/data/notifications';
import { handleConvexError } from '@/lib/errors';
import { requestReservationsPageWarmMount } from '@/lib/routing/reservations-page-module';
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
import { preparePatientVisitHighlight } from '@/utils/core/patient-visit-highlight';
import { requestOpenUpgradePricingDialog } from '@/utils/core/upgrade-pricing-dialog';

const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;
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

interface StaffNotificationTarget {
  id: string | null;
}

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

function isExternalActionUrl(actionUrl: string): boolean {
  return /^https?:\/\//.test(actionUrl);
}

function isVisitNotificationType(type: string): boolean {
  return VISIT_NOTIFICATION_TYPES.has(type);
}

function getNotificationMetadataRecord(
  notification: NotificationResponse
): Record<string, unknown> | null {
  const metadata = notification.metadata;
  if (!metadata || Array.isArray(metadata)) {
    return null;
  }

  return metadata as Record<string, unknown>;
}

function getNotificationMetadataString(
  notification: NotificationResponse,
  key: string
): string | null {
  const value = getNotificationMetadataRecord(notification)?.[key];

  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function getNotificationMetadataNumber(
  notification: NotificationResponse,
  key: string
): number | null {
  const value = getNotificationMetadataRecord(notification)?.[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function getNotificationMetadataStringArray(
  notification: NotificationResponse,
  key: string
): string[] {
  const value = getNotificationMetadataRecord(notification)?.[key];
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0
  );
}

function getNotificationTargetId(
  notification: NotificationResponse,
  key: string
): string | null {
  return (
    getNotificationMetadataString(notification, key) ?? notification.entityId
  );
}

function getPatientIdFromActionUrl(actionUrl: string | null): string | null {
  return actionUrl
    ? (PATIENT_ACTION_URL_PATTERN.exec(actionUrl)?.[1] ?? null)
    : null;
}

function getActionUrlSearchParam(
  actionUrl: string | null,
  key: string
): string | null {
  if (!actionUrl) {
    return null;
  }

  const queryStart = actionUrl.indexOf('?');
  if (queryStart === -1) {
    return null;
  }

  const hashStart = actionUrl.indexOf('#', queryStart);
  const query = actionUrl.slice(
    queryStart + 1,
    hashStart === -1 ? undefined : hashStart
  );
  const value = new URLSearchParams(query).get(key)?.trim();

  return value && value.length > 0 ? value : null;
}

function resolveStaffNotificationTarget(
  notification: NotificationResponse
): StaffNotificationTarget {
  return {
    id:
      getNotificationMetadataString(notification, 'affectedUserId') ??
      notification.entityId
  };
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

function prepareSelectClinicInvitationScrollTarget(
  notification: NotificationResponse
) {
  if (
    notification.type !== 'clinic_invited' ||
    notification.actionUrl !== '/select-clinic' ||
    typeof window === 'undefined'
  ) {
    return;
  }

  const clinicId = getNotificationMetadataString(notification, 'clinicId');
  if (!clinicId) {
    return;
  }

  window.sessionStorage.setItem(
    SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY,
    clinicId
  );
}

function prepareStaffNotificationScrollTarget(
  target: StaffNotificationTarget
): string | null {
  if (!target.id || typeof window === 'undefined') {
    return null;
  }

  window.sessionStorage.setItem(
    STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY,
    target.id
  );

  return target.id;
}

function prepareReservationsNotificationHighlight(
  target: ReservationsNotificationTarget
): boolean {
  if (target.visitIds.length === 0 || typeof window === 'undefined') {
    return false;
  }

  window.sessionStorage.setItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY,
    JSON.stringify(target)
  );

  return true;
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
      return await navigateToSalesNotificationTarget(
        resolveSalesNotificationTarget(notification),
        navigate
      );

    case 'invoice_created':
      return await navigateToSalesNotificationTarget(
        {
          invoiceId: getNotificationMetadataString(notification, 'invoiceId'),
          paymentId: null,
          patientId:
            getNotificationMetadataString(notification, 'patientId') ??
            getPatientIdFromActionUrl(notification.actionUrl)
        },
        navigate
      );

    case 'staff_added': {
      const staffTargetId = prepareStaffNotificationScrollTarget(
        resolveStaffNotificationTarget(notification)
      );

      await navigate({
        to: '/staff',
        search: {
          tab: undefined,
          filters: undefined,
          memberId: staffTargetId ?? undefined
        }
      });

      return true;
    }

    case 'trial_ending':
      requestOpenUpgradePricingDialog();

      return true;

    case 'staff_removed':
      await navigate({ to: '/staff' });

      return true;

    case 'visits_bulk_shifted': {
      prepareReservationsNotificationHighlight(
        resolveReservationsNotificationTarget(notification)
      );
      void requestReservationsPageWarmMount();
      await navigate({ to: '/reservations' });

      return true;
    }

    case 'export_ready':
      return await navigateToExportNotificationTarget(
        resolveExportNotificationTarget(notification),
        navigate
      );

    default:
      return false;
  }
}

async function navigateToInternalActionUrl(
  actionUrl: string,
  navigate: ReturnType<typeof useNavigate>,
  options?: { staffTargetId?: string | null }
): Promise<boolean> {
  const patientMatch = PATIENT_ACTION_URL_PATTERN.exec(actionUrl);
  if (patientMatch?.[1]) {
    const visitId = getActionUrlSearchParam(actionUrl, 'visitId');
    if (visitId) {
      preparePatientVisitHighlight(visitId);
      await navigate({
        to: '/patients/$patientId',
        params: {
          patientId: patientMatch[1]
        },
        search: { tab: 'teeth-diagram', visitId }
      });

      return true;
    }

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

  if (actionUrl === '/staff') {
    await navigate({
      to: '/staff',
      search: {
        tab: undefined,
        filters: undefined,
        memberId: options?.staffTargetId ?? undefined
      }
    });

    return true;
  }

  const staticRoute = STATIC_ACTION_ROUTES.find((route) => route === actionUrl);
  if (staticRoute) {
    if (staticRoute === '/reservations') {
      void requestReservationsPageWarmMount();
    }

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
        void markNotificationAsRead(notification);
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
        prepareSelectClinicInvitationScrollTarget(notification);
        const didNavigateToTypedTarget =
          await navigateToTypedNotificationTarget(notification, navigate);
        const didNavigate =
          didNavigateToTypedTarget ||
          (await navigateToInternalActionUrl(notification.actionUrl, navigate));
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
                isActionable={!!notification.actionUrl}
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
