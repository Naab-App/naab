import { useCallback } from 'react';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { resolveAssignedVisitNotificationTarget } from '@/utils/core/notifications/notification-metadata';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

export function useOpenAssignedVisitNotification() {
  const navigate = useNavigate();

  return useCallback(
    async (notification: NotificationResponse) => {
      try {
        const target = resolveAssignedVisitNotificationTarget(notification);
        if (!target) {
          return false;
        }

        preparePatientVisitHighlight(target.visitId);
        await navigate({
          to: '/patients/$patientId',
          params: { patientId: target.patientId },
          search: { tab: 'teeth-diagram', visitId: target.visitId }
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
