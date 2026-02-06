import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { GetDentistsQueryParams, GetDentistsSummaryQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetDentistsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getDentists(params)
    }),
  summary: (params?: GetDentistsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getDentistsSummary(params)
    })
};

export const dentistsListQueryOptions = queryOptions.list;
export const dentistsSummaryQueryOptions = queryOptions.summary;
