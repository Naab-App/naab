import type {
  AssignedVisitTarget,
  VisitAssignedNotificationMetadata
} from '@/@types/core/utils/visit-assigned-notification';
import type { ConvexNotification } from '@/lib/convex/api';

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
  notification: Pick<ConvexNotification, 'metadata'>
): VisitAssignedNotificationMetadata {
  const metadata = notification.metadata as Record<string, unknown> | null;

  return {
    visitId: getMetadataString(metadata, 'visitId'),
    patientId: getMetadataString(metadata, 'patientId')
  };
}

function getPatientIdFromActionUrl(actionUrl: string | null): string | null {
  if (!actionUrl) {
    return null;
  }

  const match = PATIENT_ACTION_URL_PATTERN.exec(actionUrl);

  return match?.[1] ?? null;
}

export function resolveAssignedVisitTarget(
  notification: Pick<ConvexNotification, 'actionUrl' | 'entityId' | 'metadata'>
): AssignedVisitTarget | null {
  const metadata = getVisitAssignedNotificationMetadata(notification);
  const visitId = metadata.visitId ?? notification.entityId;

  if (!visitId) {
    return null;
  }

  const patientId =
    metadata.patientId ?? getPatientIdFromActionUrl(notification.actionUrl);

  if (patientId) {
    return {
      patientId,
      visitId
    };
  }

  return null;
}
