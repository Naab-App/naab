import type {
  AssignedVisitTarget,
  VisitAssignedNotificationMetadata
} from '@/@types/core/utils/visit-assigned-notification';
import type { NotificationResponse } from '@/lib/convex/data/notifications';

export type { AssignedVisitTarget } from '@/@types/core/utils/visit-assigned-notification';

const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;

function getMetadataString(
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string | null {
  const value = metadata?.[key];

  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function getVisitAssignedNotificationMetadata(
  notification: Pick<NotificationResponse, 'metadata'>
): VisitAssignedNotificationMetadata {
  const metadata = notification.metadata as Record<string, unknown> | null;

  return {
    visitId: getMetadataString(metadata, 'visitId'),
    patientId: getMetadataString(metadata, 'patientId')
  };
}

function getPatientIdFromActionUrl(actionUrl: string | null): string | null {
  return actionUrl
    ? (PATIENT_ACTION_URL_PATTERN.exec(actionUrl)?.[1] ?? null)
    : null;
}

export function resolveAssignedVisitTarget(
  notification: Pick<
    NotificationResponse,
    'actionUrl' | 'entityId' | 'metadata'
  >
): AssignedVisitTarget | null {
  const metadata = getVisitAssignedNotificationMetadata(notification);
  const visitId = metadata.visitId ?? notification.entityId;

  if (!visitId) {
    return null;
  }

  const patientId =
    metadata.patientId ?? getPatientIdFromActionUrl(notification.actionUrl);

  return patientId ? { patientId, visitId } : null;
}
