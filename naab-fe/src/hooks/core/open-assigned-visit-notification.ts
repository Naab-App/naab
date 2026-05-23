import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getErrorMessage } from '@/lib/errors';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

const PATIENT_ACTION_URL_PATTERN = /^\/patients\/([^/?#]+)/;

export function useOpenAssignedVisitNotification() {
  const navigate = useNavigate();

  return useCallback(
    async (notification: NotificationResponse) => {
      const metadata =
        notification.metadata && !Array.isArray(notification.metadata)
          ? (notification.metadata as Record<string, unknown>)
          : null;
      const visitId = getTrimmedName(metadata?.visitId) ?? notification.entityId;
      const patientId =
        getTrimmedName(metadata?.patientId) ??
        (notification.actionUrl
          ? (PATIENT_ACTION_URL_PATTERN.exec(notification.actionUrl)?.[1] ??
            null)
          : null);
      if (!visitId || !patientId) {
        return false;
      }

      try {
        preparePatientVisitHighlight(visitId);
        await navigate({
          to: '/patients/$patientId',
          params: { patientId },
          search: { tab: 'teeth-diagram', visitId }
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
