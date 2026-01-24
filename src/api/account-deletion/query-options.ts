import { queryOptions } from '@tanstack/react-query';

import { accountDeletionKeys } from './keys';
import { getEligibleOwnersFn, getOwnedClinicsFn } from './requests';

export function ownedClinicsQueryOptions() {
  return queryOptions({
    queryKey: accountDeletionKeys.ownedClinics,
    queryFn: getOwnedClinicsFn
  });
}

export function eligibleOwnersQueryOptions() {
  return queryOptions({
    queryKey: accountDeletionKeys.eligibleOwners,
    queryFn: getEligibleOwnersFn
  });
}
