import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  ownedClinics: () =>
    tanstackQueryOptions({
      queryKey: keys.ownedClinics,
      queryFn: functions.getOwnedClinics,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  eligibleOwners: () =>
    tanstackQueryOptions({
      queryKey: keys.eligibleOwners,
      queryFn: functions.getEligibleOwners,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    })
};

export const ownedClinicsQueryOptions = queryOptions.ownedClinics;
export const eligibleOwnersQueryOptions = queryOptions.eligibleOwners;
