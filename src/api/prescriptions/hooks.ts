import type { useQueryClient } from '@tanstack/react-query';

import { keys } from './keys';
import type {
  PrescriptionListResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest
} from './types';

interface UpdatePrescriptionVariables {
  prescriptionId: string;
  body: UpdatePrescriptionRequest;
}

function replaceOptimisticWithServerData(
  queryClient: ReturnType<typeof useQueryClient>,
  serverData: PrescriptionResponse,
  patientId: string
) {
  queryClient.setQueriesData<PrescriptionListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) return old;

      const hasOptimistic = old.data.some(
        (item) =>
          item.patientId === patientId &&
          item.organizationId === '' &&
          item.dentistId === ''
      );
      if (!hasOptimistic) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.patientId === patientId &&
          item.organizationId === '' &&
          item.dentistId === ''
            ? serverData
            : item
        )
      };
    }
  );
}
