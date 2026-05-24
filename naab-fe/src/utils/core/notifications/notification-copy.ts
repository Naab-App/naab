import type {
  NotificationCopy,
  NotificationCopyOptions,
  NotificationMetadataRecord
} from '@/@types/core/utils/notifications';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { notificationI18nTypeKey } from '@naab/shared/notifications';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const STAFF_NOTIFICATION_TYPES = new Set([
  'staff_added',
  'staff_removed'
]);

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
  return getTrimmedName(getMetadataRecord(notification)?.[key]);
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
    case 'payment_received':
      return copyWithOptionalMetadata(
        notification,
        options,
        notificationI18nTypeKey(notification.type),
        patientName,
        'patientName'
      );

    case 'visit_assigned':
    case 'visit_shifted':
    case 'visit_cancelled_by_other':
    case 'visit_no_show_by_other':
    case 'staff_added':
    case 'staff_removed': {
      const isStaff = STAFF_NOTIFICATION_TYPES.has(notification.type);

      return copyWithOptionalMetadata(
        notification,
        options,
        notificationI18nTypeKey(notification.type),
        isStaff ? affectedUserName : patientName,
        isStaff ? 'name' : 'patientName'
      );
    }

    case 'clinic_invited': {
      const type = notificationI18nTypeKey(notification.type);

      return translatedCopy(
        options,
        type,
        inviterName && clinicName
          ? options.t(notificationKey(type, 'description'), {
              inviterName,
              clinicName
            })
          : notification.body
      );
    }

    case 'visits_bulk_shifted': {
      const type = notificationI18nTypeKey(notification.type);

      return {
        title:
          count !== null
            ? options.t(notificationKey(type, 'title'), { count })
            : notification.title,
        body: options.t(notificationKey(type, 'description'))
      };
    }

    case 'permission_changed':
    case 'export_ready': {
      const type =
        notification.type === 'permission_changed'
          ? 'permissionChanged'
          : notificationI18nTypeKey(notification.type);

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
