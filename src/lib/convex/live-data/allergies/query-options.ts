import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { allergiesKeys } from './keys';
import { functions } from './requests';
import type { GetAllergiesQueryParams } from '../common/api-types';

export const queryOptions = {
  list: (params?: GetAllergiesQueryParams) =>
    tanstackQueryOptions({
      queryKey: allergiesKeys.list(params),
      queryFn: () => functions.getAllergies(params),
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG
    }),
  patientAllergies: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: allergiesKeys.patientAllergyList(patientId),
      queryFn: () => functions.getPatientAllergies(patientId),
      enabled: !!patientId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const allergiesListQueryOptions = queryOptions.list;
export const patientAllergiesQueryOptions = queryOptions.patientAllergies;
