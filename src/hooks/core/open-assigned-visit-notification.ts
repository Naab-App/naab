import { useCallback } from 'react';
import type { ConvexNotification } from '@/lib/convex/api';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { resolveAssignedVisitTarget } from '@/utils/core/visit-assigned-notification';

export function useOpenAssignedVisitNotification() {
  const navigate = useNavigate();

  return useCallback(
    async (notification: ConvexNotification) => {
      try {
        const target = resolveAssignedVisitTarget(notification);

        if (!target) {
          return false;
        }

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
        toast.error(getApiErrorMessage(error));

        return false;
      }
    },
    [navigate]
  );
}
