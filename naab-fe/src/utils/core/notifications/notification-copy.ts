import type {
  NotificationCopy,
  NotificationCopyOptions,
  NotificationMetadataRecord
} from '@/@types/core/utils/notifications';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const OPTIONAL_METADATA_NOTIFICATION_TYPES = {
  visit_assigned: 'visitAssigned',
  visit_shifted: 'visitShifted',
  visit_cancelled_by_other: 'visitCancelledByOther',
  visit_no_show_by_other: 'visitNoShowByOther',
  staff_added: 'staffAdded',
  staff_removed: 'staffRemoved'
} as const;

function getMetadataRecord(
  notification: Pick<NotificationResponse, 'metadata'>
): NotificationMetadataRecord | null {
  const metadata = notification.metadata;

  return metadata && !Array.isArray(metadata) ? metadata : null;
}

function getMetadataString(
  notification: Pick<NotificationResponse, 'metadata'>,
  key: string
): string | null {
  const value = getMetadataRecord(notification)?.[key];

  return getTrimmedName(value);
}

function getMetadataNumber(
  notification: Pick<NotificationResponse, 'metadata'>,
  key: string
): number | null {
  const value = getMetadataRecord(notification)?.[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function notificationKey(type: string, part: 'description' | 'title'): string {
  return `notifications.types.${type}.${part}`;
}

function translatedCopy(
  options: NotificationCopyOptions,
  type: string,
  body: NotificationCopy['body']
): NotificationCopy {
  return {
    title: options.t(notificationKey(type, 'title')),
    body
  };
}

function copyWithOptionalMetadata(
  notification: NotificationResponse,
  options: NotificationCopyOptions,
  type: string,
  value: string | null,
  valueKey: string
): NotificationCopy {
  return translatedCopy(
    options,
    type,
    value
      ? options.t(notificationKey(type, 'description'), { [valueKey]: value })
      : notification.body
  );
}

export function getNotificationTimestamp(
  notification: Pick<NotificationResponse, 'createdAt' | 'updatedAt'>
): number {
  return Math.max(notification.createdAt, notification.updatedAt);
}

export function getNotificationCopy(
  notification: NotificationResponse,
  options: NotificationCopyOptions
): NotificationCopy {
  const patientName = getMetadataString(notification, 'patientName');
  const affectedUserName = getMetadataString(notification, 'affectedUserName');
  const inviterName = getMetadataString(notification, 'inviterName');
  const clinicName = getMetadataString(notification, 'clinicName');
  const count = getMetadataNumber(notification, 'count');

  switch (notification.type) {
    case 'payment_received': {
      return copyWithOptionalMetadata(
        notification,
        options,
        'paymentReceived',
        patientName,
        'patientName'
      );
    }

    case 'visit_assigned':
    case 'visit_shifted':
    case 'visit_cancelled_by_other':
    case 'visit_no_show_by_other':
    case 'staff_added':
    case 'staff_removed': {
      const isStaffNotification = notification.type.startsWith('staff_');

      return copyWithOptionalMetadata(
        notification,
        options,
        OPTIONAL_METADATA_NOTIFICATION_TYPES[notification.type],
        isStaffNotification ? affectedUserName : patientName,
        isStaffNotification ? 'name' : 'patientName'
      );
    }

    case 'clinic_invited':
      return translatedCopy(
        options,
        'clinicInvited',
        inviterName && clinicName
          ? options.t(notificationKey('clinicInvited', 'description'), {
              inviterName,
              clinicName
            })
          : notification.body
      );

    case 'visits_bulk_shifted':
      return {
        title:
          count !== null
            ? options.t(notificationKey('visitsBulkShifted', 'title'), {
                count
              })
            : notification.title,
        body: options.t(notificationKey('visitsBulkShifted', 'description'))
      };

    case 'permission_changed':
    case 'export_ready': {
      const type =
        notification.type === 'permission_changed'
          ? 'permissionChanged'
          : 'exportReady';

      return translatedCopy(
        options,
        type,
        options.t(notificationKey(type, 'description'))
      );
    }

    default:
      return {
        title: notification.title,
        body: notification.body
      };
  }
}
