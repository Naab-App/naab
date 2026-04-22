import type { ConvexNotification } from '@/lib/convex/api';
import type { TFunction } from 'i18next';

interface NotificationCopyOptions {
  language: string;
  t: TFunction;
}

interface NotificationCopy {
  title: string;
  body: string | null;
}

type NotificationMetadataRecord = NonNullable<ConvexNotification['metadata']>;

function getMetadataRecord(
  notification: Pick<ConvexNotification, 'metadata'>
): NotificationMetadataRecord | null {
  const metadata = notification.metadata;
  if (!metadata || Array.isArray(metadata)) {
    return null;
  }

  return metadata;
}

function getMetadataString(
  notification: Pick<ConvexNotification, 'metadata'>,
  key: string
): string | null {
  const value = getMetadataRecord(notification)?.[key];

  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function getMetadataNumber(
  notification: Pick<ConvexNotification, 'metadata'>,
  key: string
): number | null {
  const value = getMetadataRecord(notification)?.[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function formatNotificationCurrency(
  amount: number,
  currency: string | null,
  language: string
): string {
  const normalizedLanguage = language.startsWith('ar') ? 'ar' : 'en';
  const normalizedCurrency = currency && currency.length > 0 ? currency : 'ILS';

  try {
    return new Intl.NumberFormat(normalizedLanguage, {
      style: 'currency',
      currency: normalizedCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  } catch {
    return amount.toLocaleString(normalizedLanguage, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }
}

export function getConvexNotificationTimestamp(
  notification: Pick<ConvexNotification, 'createdAt' | 'updatedAt'>
): number {
  return Math.max(notification.createdAt, notification.updatedAt);
}

export function getConvexNotificationCopy(
  notification: ConvexNotification,
  options: NotificationCopyOptions
): NotificationCopy {
  const patientName = getMetadataString(notification, 'patientName');
  const affectedUserName = getMetadataString(notification, 'affectedUserName');
  const inviterName = getMetadataString(notification, 'inviterName');
  const clinicName = getMetadataString(notification, 'clinicName');
  const amount = getMetadataNumber(notification, 'amount');
  const yourCut = getMetadataNumber(notification, 'yourCut');
  const count = getMetadataNumber(notification, 'count');
  const currency = getMetadataString(notification, 'currency');

  switch (notification.type) {
    case 'payment_received': {
      if (patientName && amount !== null && yourCut !== null) {
        return {
          title: options.t('notifications.types.paymentReceived.title'),
          body: options.t('notifications.types.paymentReceived.description', {
            patientName,
            amount: formatNotificationCurrency(
              amount,
              currency,
              options.language
            ),
            yourCut: formatNotificationCurrency(
              yourCut,
              currency,
              options.language
            )
          })
        };
      }

      return {
        title: options.t('notifications.types.paymentReceived.title'),
        body: notification.body
      };
    }

    case 'visit_assigned':
      return {
        title: options.t('notifications.types.visitAssigned.title'),
        body: patientName
          ? options.t('notifications.types.visitAssigned.description', {
              patientName
            })
          : notification.body
      };

    case 'visit_shifted':
      return {
        title: options.t('notifications.types.visitShifted.title'),
        body: patientName
          ? options.t('notifications.types.visitShifted.description', {
              patientName
            })
          : notification.body
      };

    case 'visits_bulk_shifted':
      return {
        title:
          count !== null
            ? options.t('notifications.types.visitsBulkShifted.title', {
                count
              })
            : notification.title,
        body: options.t('notifications.types.visitsBulkShifted.description')
      };

    case 'visit_cancelled_by_other':
      return {
        title: options.t('notifications.types.visitCancelledByOther.title'),
        body: patientName
          ? options.t('notifications.types.visitCancelledByOther.description', {
              patientName
            })
          : notification.body
      };

    case 'visit_no_show_by_other':
      return {
        title: options.t('notifications.types.visitNoShowByOther.title'),
        body: patientName
          ? options.t('notifications.types.visitNoShowByOther.description', {
              patientName
            })
          : notification.body
      };

    case 'staff_added':
      return {
        title: options.t('notifications.types.staffAdded.title'),
        body: affectedUserName
          ? options.t('notifications.types.staffAdded.description', {
              name: affectedUserName
            })
          : notification.body
      };

    case 'staff_removed':
      return {
        title: options.t('notifications.types.staffRemoved.title'),
        body: affectedUserName
          ? options.t('notifications.types.staffRemoved.description', {
              name: affectedUserName
            })
          : notification.body
      };

    case 'clinic_invited':
      return {
        title: options.t('notifications.types.clinicInvited.title'),
        body:
          inviterName && clinicName
            ? options.t('notifications.types.clinicInvited.description', {
                inviterName,
                clinicName
              })
            : notification.body
      };

    case 'permission_changed':
      return {
        title: options.t('notifications.types.permissionChanged.title'),
        body: options.t('notifications.types.permissionChanged.description')
      };

    case 'export_ready':
      return {
        title: options.t('notifications.types.exportReady.title'),
        body: options.t('notifications.types.exportReady.description')
      };

    default:
      return {
        title: notification.title,
        body: notification.body
      };
  }
}
