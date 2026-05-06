import { useCallback } from 'react';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getAppErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { preparePatientVisitHighlight } from '@/utils/core/patient-visit-highlight';
import { resolveAssignedVisitTarget } from '@/utils/core/visit-assigned-notification';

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
        toast.error(getAppErrorMessage(error));

        return false;
      }
    },
    [navigate]
  );
}
