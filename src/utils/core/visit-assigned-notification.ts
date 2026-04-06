import { api } from '@/api';
import type { NotificationResponse } from '@/api/notifications/types';
import type { QueryClient } from '@tanstack/react-query';

interface VisitAssignedNotificationMetadata {
  visitId: string | null;
  patientId: string | null;
  patientName: string | null;
  assignedBy: string | null;
}

export interface AssignedVisitTarget {
  patientId: string;
  visitId: string;
}

function getMetadataString(
  metadata: Record<string, unknown> | null,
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
    patientId: getMetadataString(metadata, 'patientId'),
    patientName: getMetadataString(metadata, 'patientName'),
    assignedBy: getMetadataString(metadata, 'assignedBy')
  };
}

export async function resolveAssignedVisitTarget(
  queryClient: QueryClient,
  notification: NotificationResponse
): Promise<AssignedVisitTarget | null> {
  const metadata = getVisitAssignedNotificationMetadata(notification);
  const visitId = metadata.visitId;

  if (!visitId) {
    return null;
  }

  if (metadata.patientId) {
    return {
      patientId: metadata.patientId,
      visitId
    };
  }

  const visit = await queryClient.fetchQuery({
    ...api.visits.queryOptions.detail(visitId),
    staleTime: 0
  });

  if (!visit.patientId) {
    return null;
  }

  return {
    patientId: visit.patientId,
    visitId: visit.id
  };
}
