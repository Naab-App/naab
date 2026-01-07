import type { QueryClient } from '@tanstack/react-query';

import { patientAttachmentsKeys } from './keys';

export function invalidatePatientAttachments(
  queryClient: QueryClient,
  patientId?: string
) {
  if (patientId) {
    queryClient.invalidateQueries({
      queryKey: patientAttachmentsKeys.byPatient(patientId)
    });
  }
  queryClient.invalidateQueries({
    queryKey: patientAttachmentsKeys.lists()
  });
}
