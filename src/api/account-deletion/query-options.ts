import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  ownedClinics: () =>
    tanstackQueryOptions({
      queryKey: keys.ownedClinics,
      queryFn: functions.getOwnedClinics
    }),
  eligibleOwners: () =>
    tanstackQueryOptions({
      queryKey: keys.eligibleOwners,
      queryFn: functions.getEligibleOwners
    })
};

export const ownedClinicsQueryOptions = queryOptions.ownedClinics;
export const eligibleOwnersQueryOptions = queryOptions.eligibleOwners;
