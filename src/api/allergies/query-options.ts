import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { allergiesKeys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  list: () =>
    tanstackQueryOptions({
      queryKey: allergiesKeys.list(),
      queryFn: () => functions.getAllergies(),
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
