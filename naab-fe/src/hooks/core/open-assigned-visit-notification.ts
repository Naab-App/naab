import { useCallback } from 'react';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;

function metadataString(
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string | null {
  const value = metadata?.[key];

  return typeof value === 'string' && value.length > 0 ? value : null;
}

function resolveAssignedVisitTarget(
  notification: Pick<
    NotificationResponse,
    'actionUrl' | 'entityId' | 'metadata'
  >
): { patientId: string; visitId: string } | null {
  const metadata = notification.metadata as Record<string, unknown> | null;
  const visitId = metadataString(metadata, 'visitId') ?? notification.entityId;

  if (!visitId) {
    return null;
  }

  const patientId =
    metadataString(metadata, 'patientId') ??
    (notification.actionUrl
      ? (PATIENT_ACTION_URL_PATTERN.exec(notification.actionUrl)?.[1] ?? null)
      : null);

  return patientId ? { patientId, visitId } : null;
}

export function useOpenAssignedVisitNotification() {
  const navigate = useNavigate();

  return useCallback(
    async (notification: NotificationResponse) => {
      try {
        const target = resolveAssignedVisitTarget(notification);

        if (!target) {
          return false;
        }

        preparePatientVisitHighlight(target.visitId);
        await navigate({
          to: '/patients/$patientId',
          params: {
            patientId: target.patientId
          },
          search: {
            tab: 'teeth-diagram',
            visitId: target.visitId
          }
        });

        return true;
      } catch (error) {
        toast.error(getErrorMessage(error));

        return false;
      }
    },
    [navigate]
  );
}
