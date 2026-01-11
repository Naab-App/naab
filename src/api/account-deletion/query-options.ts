import { queryOptions } from '@tanstack/react-query';

import { accountDeletionKeys } from './keys';
import { getOwnedClinicsFn, getPendingDeletionStatusFn } from './requests';

export function ownedClinicsQueryOptions() {
  return queryOptions({
    queryKey: accountDeletionKeys.ownedClinics,
    queryFn: getOwnedClinicsFn,
  });
}

export function pendingDeletionStatusQueryOptions() {
  return queryOptions({
    queryKey: accountDeletionKeys.status,
    queryFn: getPendingDeletionStatusFn,
  });
}
