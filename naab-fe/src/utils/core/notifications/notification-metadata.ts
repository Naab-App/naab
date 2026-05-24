import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getTrimmedName } from '@/utils/common/trimmed-string';

export const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;

type NotificationMetadataSource = Pick<NotificationResponse, 'metadata'>;

function getMetadataValue(
  notification: NotificationMetadataSource,
  key: string
): unknown {
  const metadata = notification.metadata;
  if (!metadata || Array.isArray(metadata)) {
    return undefined;
  }

  return metadata[key];
}

export function getNotificationMetadataString(
  notification: NotificationMetadataSource,
  key: string
): string | null {
  return getTrimmedName(getMetadataValue(notification, key));
}

export function getNotificationMetadataNumber(
  notification: NotificationMetadataSource,
  key: string
): number | null {
  const value = getMetadataValue(notification, key);

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function getNotificationMetadataStringArray(
  notification: NotificationMetadataSource,
  key: string
): string[] {
  const value = getMetadataValue(notification, key);

  return Array.isArray(value)
    ? value.flatMap((item) => {
        const trimmed = getTrimmedName(item);

        return trimmed ? [trimmed] : [];
      })
    : [];
}

export function getNotificationTargetId(
  notification: Pick<NotificationResponse, 'metadata' | 'entityId'>,
  key: string
): string | null {
  return (
    getNotificationMetadataString(notification, key) ?? notification.entityId
  );
}

export function getPatientIdFromActionUrl(
  actionUrl: string | null | undefined
): string | null {
  return actionUrl
    ? (PATIENT_ACTION_URL_PATTERN.exec(actionUrl)?.[1] ?? null)
    : null;
}

export function getActionUrlSearchParam(
  actionUrl: string | null | undefined,
  key: string
): string | null {
  if (!actionUrl) {
    return null;
  }

  try {
    return getTrimmedName(
      new URL(actionUrl, 'http://local').searchParams.get(key)
    );
  } catch {
    return null;
  }
}

export interface AssignedVisitNotificationTarget {
  patientId: string;
  visitId: string;
}

export function resolveAssignedVisitNotificationTarget(
  notification: Pick<
    NotificationResponse,
    'metadata' | 'entityId' | 'actionUrl'
  >
): AssignedVisitNotificationTarget | null {
  const visitId = getNotificationTargetId(notification, 'visitId');
  if (!visitId) {
    return null;
  }

  const patientId =
    getNotificationMetadataString(notification, 'patientId') ??
    getPatientIdFromActionUrl(notification.actionUrl);
  if (!patientId) {
    return null;
  }

  return { patientId, visitId };
}
