import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { allergiesKeys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  list: () =>
    tanstackQueryOptions({
      queryKey: allergiesKeys.list(),
      queryFn: () => functions.getAllergies(),
    }),
  patientAllergies: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: allergiesKeys.patientAllergyList(patientId),
      queryFn: () => functions.getPatientAllergies(patientId),
      enabled: !!patientId,
    }),
};

export const allergiesListQueryOptions = queryOptions.list;
export const patientAllergiesQueryOptions = queryOptions.patientAllergies;
