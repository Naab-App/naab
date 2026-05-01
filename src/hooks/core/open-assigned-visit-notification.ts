import { useCallback } from 'react';
import type { NotificationResponse } from '@/lib/convex/data/notifications';
import { getAppErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { PATIENT_VISIT_NOTIFICATION_HIGHLIGHT_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { resolveAssignedVisitTarget } from '@/utils/core/visit-assigned-notification';

function preparePatientVisitHighlight(visitId: string) {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(
    PATIENT_VISIT_NOTIFICATION_HIGHLIGHT_STORAGE_KEY,
    visitId
  );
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
        toast.error(getAppErrorMessage(error));

        return false;
      }
    },
    [navigate]
  );
}
